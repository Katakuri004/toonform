export function timeIt<T>(label: string, fn: () => T): { result: T; ms: number } {
	const start = performanceNow();
	const result = fn();
	const ms = performanceNow() - start;
	return { result, ms };
}

function performanceNow(): number {
	if (typeof performance !== 'undefined' && performance.now) return performance.now();
	const hr = typeof process !== 'undefined' && process.hrtime ? process.hrtime() : [0, 0];
	return hr[0] * 1000 + hr[1] / 1e6;
}


