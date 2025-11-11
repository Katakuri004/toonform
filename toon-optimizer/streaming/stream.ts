import type { ConvertOptions } from '../types/index';
import { analyzeStructure } from '../core/heuristics';

type Row = Record<string, unknown>;

export interface StreamTOONOptions extends ConvertOptions {
	columns?: string[]; // if omitted, infer from first row
	headerName?: string; // e.g., 'rows'
	perChunk?: number; // how many rows to emit per read
}

/**
 * Stream textual TOON for arrays of objects with consistent keys.
 * Output example:
 * rows[2]{id,name}:
 *   1,Alice
 *   2,Bob
 */
export function streamTOON(
	source: Iterable<Row> | AsyncIterable<Row>,
	opts?: StreamTOONOptions
): any {
	let ReadableCtor: any;
	try {
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		ReadableCtor = require('stream').Readable;
	} catch {
		throw new Error('streamTOON requires Node.js stream module at runtime.');
	}
	const iterator = getAsyncIterator(source);
	const perChunk = Math.max(1, opts?.perChunk ?? 32);
	const name = opts?.headerName ?? 'rows';
	let columns = opts?.columns;
	let started = false;
	let count = 0;
	return new ReadableCtor({
		async read() {
			try {
				if (!started) {
					started = true;
					// infer columns from first row if needed
					const first = await iterator.next();
					if (first.done) {
						this.push(`${name}[0]{}:\n`);
						this.push(null);
						return;
					}
					if (!columns) columns = Object.keys(first.value);
					this.push(`${name}[?]{${columns.join(',')}}:\n`);
					this.push(`  ${columns.map((c) => stringify(first.value[c])).join(',')}\n`);
					count++;
				}
				for (let i = 0; i < perChunk; i++) {
					const next = await iterator.next();
					if (next.done) {
						// Fix the header count by rewriting the first line is not trivial in streaming;
						// we keep '?' as count marker. A wrapper can finalize count if needed.
						this.push(null);
						return;
					}
					this.push(`  ${columns!.map((c) => stringify(next.value[c])).join(',')}\n`);
					count++;
				}
			} catch (err) {
				this.destroy(err as Error);
			}
		}
	});
}

function stringify(v: unknown): string {
	if (v === null || v === undefined) return '';
	if (typeof v === 'string') return escapeCsv(v);
	if (typeof v === 'number' || typeof v === 'boolean') return String(v);
	return escapeCsv(JSON.stringify(v));
}

function escapeCsv(s: string): string {
	if (/[,\n"]/.test(s)) {
		return `"${s.replace(/"/g, '""')}"`;
	}
	return s;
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


