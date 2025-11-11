import { analyzeSavings } from '../core/analyzer';
import { toTOON, stringifyTOON } from '../core/encoder';
import { timeIt } from '../utils/profiler';

function randomObject(size = 100): any {
	const obj: any = {};
	for (let i = 0; i < size; i++) {
		obj['key_' + (i % 10)] = 'value_' + (i % 50);
	}
	return obj;
}

function run() {
	const data = Array.from({ length: 1000 }, () => randomObject(20));
	const t1 = timeIt('json_stringify', () => JSON.stringify(data));
	const jsonStr = t1.result;

	const t2 = timeIt('toon_encode', () => {
		const toon = toTOON(data as any);
		return stringifyTOON(toon);
	});
	const toonStr = t2.result;

	const analysis = analyzeSavings(data);
	// eslint-disable-next-line no-console
	console.log({
		jsonBytes: jsonStr.length,
		toonBytes: toonStr.length,
		jsonMs: t1.ms,
		toonMs: t2.ms,
		recommended: analysis.recommended,
		estimatedSavingsPct: Number(analysis.estimatedSavingsPct.toFixed(2))
	});
}

run();


