#!/usr/bin/env node
/* eslint-disable no-console, @typescript-eslint/no-var-requires */
declare const require: any;
const fs = require('fs') as any;
const path = require('path') as any;
import { analyzeSavings } from '../core/analyzer';
import { toTOON } from '../index';

function printHelp() {
	console.log(`toon - TOON Optimizer CLI

Usage:
  toon convert <file> [--output <outFile>] [--threshold 0.2] [--replace]
  toon analyze <file> [--provider openai] [--model gpt-4o-mini]
  toon watch <dir> --auto-convert
`);
}

function getArg(flag: string, fallback?: string) {
	const argv: string[] = (globalThis as any).process?.argv ?? [];
	const idx = argv.indexOf(flag);
	if (idx >= 0 && idx + 1 < argv.length) return argv[idx + 1];
	return fallback;
}

async function main() {
	const argv: string[] = (globalThis as any).process?.argv ?? [];
	const cmd = argv[2];
	if (!cmd || cmd === '--help' || cmd === '-h') return printHelp();

	if (cmd === 'convert') {
		const file = argv[3];
		if (!file) return printHelp();
		const st = fs.statSync(path.resolve(file));
		if (st.size > 100 * 1024 * 1024) {
			console.error('Refusing to convert files larger than 100MB by default.');
			((globalThis as any).process?.exit ?? (() => {}))(2);
		}
		const content = fs.readFileSync(path.resolve(file), 'utf8');
		const json = JSON.parse(content);
		const toon = toTOON(json); // text
		const outPath = getArg('--output', file.replace(/\.json$/i, '.toon'))!;
		fs.writeFileSync(path.resolve(outPath), toon);
		console.log(`Wrote ${outPath}`);
		return;
	}
	if (cmd === 'analyze') {
		const file = argv[3];
		if (!file) return printHelp();
		const provider = getArg('--provider', 'openai') as any;
		const model = getArg('--model', 'gpt-4o-mini')!;
		const concise = argv.includes('--summary');
		const content = fs.readFileSync(path.resolve(file), 'utf8');
		const json = JSON.parse(content);
		const result = analyze(json, provider, model, concise);
		console.log(result);
		return;
	}
	if (cmd === 'watch') {
		console.log('Watch mode prototype not implemented in this environment.');
		return;
	}
	printHelp();
}

function analyze(data: unknown, provider: 'openai' | 'anthropic' | 'google', model: string, concise: boolean) {
	return analyzeSavings(data, {
		cost: { provider, model },
		conciseSummary: concise
	});
}

main().catch((e) => {
	console.error(e);
	((globalThis as any).process?.exit ?? (() => {}))(1);
});


