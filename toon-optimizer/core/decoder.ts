import type { TOONDocument } from '../types/index';

type JSONValue = string | number | boolean | null | JSONObject | JSONArray;
interface JSONObject { [key: string]: JSONValue }
interface JSONArray extends Array<JSONValue> {}

function isObjectArrayMarker(arr: unknown[]): boolean {
	return arr.length > 0 && arr[0] === 0;
}
function isArrayMarker(arr: unknown[]): boolean {
	return arr.length > 0 && arr[0] === 1;
}

function decodeValue(encoded: unknown, keys: string[]): JSONValue {
	if (Array.isArray(encoded)) {
		if (isObjectArrayMarker(encoded)) {
			// Use null-prototype object to reduce prototype pollution surface
			const obj: JSONObject = Object.create(null);
			// Pairs after the leading 0: [keyIndex, value, keyIndex, value, ...]
			for (let i = 1; i < encoded.length; i += 2) {
				const keyIndex = encoded[i] as number;
				if (typeof keyIndex !== 'number' || keyIndex < 0 || keyIndex >= keys.length) {
					throw new Error('Invalid TOON key index');
				}
				const key = keys[keyIndex];
				const value = decodeValue(encoded[i + 1], keys);
				obj[key] = value;
			}
			return obj;
		}
		if (isArrayMarker(encoded)) {
			const out: JSONArray = [];
			for (let i = 1; i < encoded.length; i++) {
				out.push(decodeValue(encoded[i], keys));
			}
			return out;
		}
	}
	// primitives pass through
	return encoded as JSONValue;
}

export function fromTOON(doc: TOONDocument): JSONValue {
	if (!doc || doc.t !== 'TOON1' || !Array.isArray(doc.k)) {
		throw new Error('Invalid TOON document');
	}
	return decodeValue(doc.v, doc.k);
}


