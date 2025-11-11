import type { TOONDocument, EncoderStats, ConvertOptions, Limits } from '../types/index';

type JSONValue = string | number | boolean | null | JSONObject | JSONArray;
interface JSONObject { [key: string]: JSONValue }
interface JSONArray extends Array<JSONValue> {}

interface BuildContext {
	keyToIndex: Map<string, number>;
	keys: string[];
}

interface GuardState {
	limits: Required<Limits>;
	approxBytes: number;
}

const DEFAULT_LIMITS: Required<Limits> = {
	maxInputBytes: 50 * 1024 * 1024,
	maxDepth: 128,
	maxArrayLength: 1_000_000,
	maxObjectKeys: 100_000,
	maxKeyLength: 1024,
	maxStringLength: 10_000_000,
	maxDistinctKeys: 1_000_000
};

function isPlainObject(value: unknown): value is JSONObject {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function collectKeys(value: JSONValue, ctx: BuildContext, guard: GuardState): void {
	const stack: Array<{ v: JSONValue; depth: number }> = [{ v: value, depth: 0 }];
	while (stack.length) {
		const { v, depth } = stack.pop()!;
		if (depth > guard.limits.maxDepth) throw new Error('Max depth exceeded');
		if (isPlainObject(v)) {
			const keys = Object.keys(v);
			if (keys.length > guard.limits.maxObjectKeys) throw new Error('Max object keys exceeded');
			for (const key of keys) {
				if (key.length > guard.limits.maxKeyLength) throw new Error('Max key length exceeded');
				if (!ctx.keyToIndex.has(key)) {
					if (ctx.keys.length >= guard.limits.maxDistinctKeys) throw new Error('Max distinct keys exceeded');
					ctx.keyToIndex.set(key, ctx.keys.length);
					ctx.keys.push(key);
				}
				stack.push({ v: (v as JSONObject)[key], depth: depth + 1 });
			}
		} else if (Array.isArray(v)) {
			if (v.length > guard.limits.maxArrayLength) throw new Error('Max array length exceeded');
			for (let i = 0; i < v.length; i++) {
				stack.push({ v: v[i] as JSONValue, depth: depth + 1 });
			}
		} else if (typeof v === 'string') {
			if (v.length > guard.limits.maxStringLength) throw new Error('Max string length exceeded');
			guard.approxBytes += v.length;
		}
	}
}

// Encoded object marker = 0
// Encoded array marker  = 1
type EncodedValue = unknown;

function encodeValue(value: JSONValue, ctx: BuildContext, guard: GuardState): EncodedValue {
	const stack: Array<{ v: JSONValue; k?: number; out?: unknown[] }> = [{ v: value }];
	const results: unknown[] = [];
	// We will simulate recursion using a manual stack and produce results post-order.
	while (stack.length) {
		const frame = stack.pop()!;
		const v = frame.v;
		if (isPlainObject(v)) {
			const objOut: unknown[] = [0];
			const keys = Object.keys(v);
			for (let i = keys.length - 1; i >= 0; i--) {
				const key = keys[i];
				const idx = ctx.keyToIndex.get(key)!;
				// push value first (processed later), then record key index and a placeholder
				stack.push({ v: v[key] as JSONValue });
				// we push a small marker to results to indicate we should append after child resolves
				results.push({ type: 'PAIR', idx, target: objOut });
			}
			results.push({ type: 'COMMIT', target: objOut });
		} else if (Array.isArray(v)) {
			const arrOut: unknown[] = [1];
			for (let i = v.length - 1; i >= 0; i--) {
				stack.push({ v: v[i] as JSONValue });
				results.push({ type: 'PUSH', target: arrOut });
			}
			results.push({ type: 'COMMIT', target: arrOut });
		} else {
			results.push(v as unknown);
		}
	}
	// Now fold results into final structure
	const buildStack: unknown[] = [];
	for (const token of results) {
		if (typeof token !== 'object' || token === null) {
			buildStack.push(token);
			continue;
		}
		const t: any = token;
		if (t.type === 'PUSH') {
			const val = buildStack.pop();
			t.target.push(val);
		} else if (t.type === 'PAIR') {
			const val = buildStack.pop();
			t.target.push(t.idx);
			t.target.push(val);
		} else if (t.type === 'COMMIT') {
			buildStack.push(t.target);
		}
	}
	return buildStack[0] as unknown;
}

function maybeValidate(data: unknown, opts?: ConvertOptions) {
	if (opts?.validate && opts?.schema) {
		// Avoid hard dependency on zod - we just expect a compatible API
		if (typeof opts.schema.parse === 'function') {
			opts.schema.parse(data);
		} else if (typeof opts.schema.safeParse === 'function') {
			const res = opts.schema.safeParse(data);
			if (!res.success) {
				throw new Error('Validation failed');
			}
		} else {
			throw new Error('Unsupported schema: expected zod-like interface');
		}
	}
}

export interface ToTOONResult {
	toon: TOONDocument;
	stats: EncoderStats;
}

export function toTOON(data: JSONValue, opts?: ConvertOptions): TOONDocument {
	maybeValidate(data, opts);
	const limits: Limits = { ...(opts?.limits ?? {}) };
	const guard: GuardState = { limits: { ...DEFAULT_LIMITS, ...limits }, approxBytes: 0 };
	// approximate input bytes if supplied as a stringifiable structure
	try {
		const approx = JSON.stringify(data)?.length ?? 0;
		if (approx > guard.limits.maxInputBytes) throw new Error('Max input size exceeded');
		guard.approxBytes = approx;
	} catch {
		// If not stringifiable yet, rely on traversal checks
	}
	const ctx: BuildContext = { keyToIndex: new Map(), keys: [] };
	collectKeys(data, ctx, guard);
	const encoded = encodeValue(data, ctx, guard);
	const doc: TOONDocument = { t: 'TOON1', k: ctx.keys, v: encoded };
	return doc;
}

export function stringifyTOON(doc: TOONDocument): string {
	// Compact stringify to reduce whitespace tokens
	return JSON.stringify(doc);
}


