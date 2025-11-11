import type { StructureSummary } from '../types/index';

type JSONValue = any;

export function analyzeStructure(data: JSONValue): StructureSummary {
	let maxDepth = 0;
	let arrayCount = 0;
	const depthThreshold = 3;
	function depth(v: JSONValue, d: number) {
		if (d > maxDepth) maxDepth = d;
		if (v && typeof v === 'object') {
			if (Array.isArray(v)) {
				arrayCount++;
				for (const it of v) depth(it, d + 1);
			} else {
				for (const k of Object.keys(v)) depth(v[k], d + 1);
			}
		}
	}
	depth(data, 0);

	let verdict: StructureSummary['verdict'] = 'mixed';
	let reason = 'Mixed structure.';
	let rowCount = 0;
	let keyConsistency = 0;

	if (Array.isArray(data) && data.every((r) => r && typeof r === 'object' && !Array.isArray(r))) {
		const rows = data as Array<Record<string, unknown>>;
		rowCount = rows.length;
		const keyCounts = new Map<string, number>();
		const rowKeySets: string[][] = [];
		for (const r of rows) {
			const keys = Object.keys(r).sort();
			rowKeySets.push(keys);
			for (const k of keys) keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
		}
		const commonKeys = [...keyCounts.entries()]
			.filter(([, c]) => c >= Math.ceil(rows.length * 0.8))
			.map(([k]) => k)
			.sort();
		let stable = 0;
		for (const ks of rowKeySets) {
			if (arrayEqual(ks, commonKeys)) stable++;
		}
		keyConsistency = rows.length === 0 ? 0 : stable / rows.length;
		if (commonKeys.length > 0 && keyConsistency >= 0.8) {
			verdict = 'tabular';
			reason = 'Array of objects with consistent keys.';
		} else {
			verdict = 'mixed';
			reason = 'Array of objects but key sets vary between rows.';
		}
	} else {
		if (maxDepth > 3) {
			verdict = 'deeply_nested';
			reason = `Deep nesting detected (max depth ${maxDepth}).`;
		} else {
			verdict = 'non_tabular';
			reason = 'Data is not an array of objects suitable for tabular encoding.';
		}
	}

	return {
		maxDepth,
		arrayCount,
		rowCount,
		keyConsistency,
		verdict,
		reason,
		depthThreshold,
		exceededBy: Math.max(0, maxDepth - depthThreshold)
	};
}

export function shouldConvert(structure: StructureSummary): boolean {
	if (structure.verdict !== 'tabular') return false;
	if (structure.maxDepth > 3) return false;
	if (structure.rowCount < 2) return false;
	return true;
}

function arrayEqual(a: string[], b: string[]): boolean {
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
	return true;
}


