/* eslint-disable no-console */
import { toTOON } from '../../toon-optimizer/core/encoder';
import { fromTOON } from '../../toon-optimizer/core/decoder';

function randomValue(depth = 0): any {
	if (depth > 4) return Math.random() < 0.5 ? null : Math.random().toString(36);
	const r = Math.random();
	if (r < 0.2) return null;
	if (r < 0.4) return Math.random() < 0.5;
	if (r < 0.6) return Math.floor(Math.random() * 1000);
	if (r < 0.8) return Math.random().toString(36).repeat(Math.random() < 0.1 ? 10 : 1);
	// object or array
	if (Math.random() < 0.5) {
		const arr: any[] = [];
		const n = Math.floor(Math.random() * 10);
		for (let i = 0; i < n; i++) arr.push(randomValue(depth + 1));
		return arr;
	}
	const obj: any = {};
	const n = Math.floor(Math.random() * 10);
	for (let i = 0; i < n; i++) obj['k' + Math.floor(Math.random() * 5)] = randomValue(depth + 1);
	return obj;
}

for (let i = 0; i < 1000; i++) {
	const value = randomValue();
	const toon = toTOON(value);
	const back = fromTOON(toon);
	const a = JSON.stringify(value);
	const b = JSON.stringify(back);
	if (a !== b) {
		console.error('Mismatch', { a, b });
		process.exit(1);
	}
}
console.log('Fuzz OK');


