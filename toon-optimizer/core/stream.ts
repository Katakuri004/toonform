import { toTOON } from './encoder';
import type { ConvertOptions, TOONDocument, Limits } from '../types/index';

type JSONObject = { [key: string]: unknown };

export interface ToTOONStreamOptions extends ConvertOptions {
	// If provided, avoids pre-scanning first item to build key dictionary.
	presetKeys?: string[];
	abortSignal?: AbortSignal;
	itemCap?: number; // max number of items to emit
	perChunkLimit?: number; // max items per read cycle
}

/**
 * Create a Node.js Readable stream that emits a TOON-encoded array-of-objects incrementally.
 * Notes:
 * - Assumes input is (async) iterable of JSON objects (array items).
 * - Builds key dictionary from the first item unless `presetKeys` is provided.
 * - Output is a single JSON string stream, starting with the TOON header and an opening array.
 */
export function toTOONStream(
	source: Iterable<JSONObject> | AsyncIterable<JSONObject>,
	opts?: ToTOONStreamOptions
): any {
	// Lazy require to avoid hard dependency when used in non-Node environments.
	let ReadableCtor: any;
	try {
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		ReadableCtor = require('stream').Readable;
	} catch {
		throw new Error('toTOONStream requires Node.js stream module at runtime.');
	}

	const iterator = getAsyncIterator(source);
	let started = false;
	let firstChunkDone = false;
	let index = 0;
	let header: TOONDocument | null = null;
	let presetKeys = opts?.presetKeys;
	const itemCap = typeof opts?.itemCap === 'number' ? opts!.itemCap! : Number.POSITIVE_INFINITY;
	const perChunkLimit = Math.max(1, opts?.perChunkLimit ?? 16);

	return new ReadableCtor({
		read: async function () {
			try {
				if (opts?.abortSignal?.aborted) {
					this.destroy(new Error('Stream aborted'));
					return;
				}
				if (!started) {
					started = true;
					// Prime the header based on the first item if no preset keys.
					let firstItem: IteratorResult<JSONObject> | null = null;
					if (!presetKeys) {
						firstItem = await iterator.next();
						if (firstItem.done) {
							// Empty input: emit an empty TOON array
							const emptyDoc: TOONDocument = { t: 'TOON1', k: [], v: [1] };
							this.push(JSON.stringify(emptyDoc));
							this.push(null);
							return;
						}
						const firstDoc = toTOON([firstItem.value] as unknown as any, opts);
						// The encoded array is [1, <encoded item>]
						header = { t: 'TOON1', k: firstDoc.k, v: [1] };
						this.push(JSON.stringify(header).slice(0, -1)); // strip trailing }
						this.push(','); // continue JSON: append items into v array
						this.push('"v":[');
						// write first encoded element
						const firstEncoded = (firstDoc.v as unknown[])[1];
						this.push(JSON.stringify(firstEncoded));
						firstChunkDone = true;
						index++;
						if (index >= itemCap) {
							this.push(']}');
							this.push(null);
							return;
						}
					} else {
						// Use provided keys
						header = { t: 'TOON1', k: presetKeys, v: [1] };
						this.push(JSON.stringify(header).slice(0, -1));
						this.push(',');
						this.push('"v":[');
						firstChunkDone = false;
					}
				}

				// Continue emitting remaining items
				for (let i = 0; i < perChunkLimit; i++) {
					if (opts?.abortSignal?.aborted) {
						this.destroy(new Error('Stream aborted'));
						return;
					}
					const next = await iterator.next();
					if (next.done) {
						// Close the array and the document
						this.push(']}');
						this.push(null);
						return;
					}
					// Encode single-item array to reuse the encoder dictionary
					const doc = toTOON([next.value] as unknown as any, opts);
					if (!header) header = { t: 'TOON1', k: doc.k, v: [1] };
					if (!arraysEqual(header.k, doc.k)) {
						// For v1, we require stable keys in streaming mode.
						throw new Error('Streaming mode requires stable key dictionary across items.');
					}
					if (index > 0 || firstChunkDone) this.push(',');
					const encodedItem = (doc.v as unknown[])[1];
					this.push(JSON.stringify(encodedItem));
					index++;
					if (index >= itemCap) {
						this.push(']}');
						this.push(null);
						return;
					}
				}
			} catch (err) {
				process.nextTick(() => this.destroy(err as Error));
			}
		}
	});
}

function getAsyncIterator<T>(src: Iterable<T> | AsyncIterable<T>): AsyncIterator<T> {
	if ((src as any)[Symbol.asyncIterator]) {
		return (src as AsyncIterable<T>)[Symbol.asyncIterator]();
	}
	const it = (src as Iterable<T>)[Symbol.iterator]();
	return {
		next: async () => it.next() as IteratorResult<T>,
		return: async () => (it as any).return ? (it as any).return() : { done: true, value: undefined as any },
		throw: async (e: unknown) => (it as any).throw ? (it as any).throw(e) : Promise.reject(e)
	};
}

function arraysEqual(a: string[], b: string[]): boolean {
	if (a === b) return true;
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) return false;
	}
	return true;
}


