#!/usr/bin/env node
/* Bootstraps ts-node for the TypeScript CLI */
try {
	// Force CJS transpile for environments without NodeNext tsconfig
	process.env.TS_NODE_TRANSPILE_ONLY = process.env.TS_NODE_TRANSPILE_ONLY || 'true';
	process.env.TS_NODE_COMPILER_OPTIONS =
		process.env.TS_NODE_COMPILER_OPTIONS ||
		JSON.stringify({ module: 'commonjs', moduleResolution: 'node' });
	require('ts-node/register/transpile-only');
} catch (e) {
	console.error('ts-node is required. Install with: npm i -D ts-node typescript');
	process.exit(1);
}
(async () => {
	// Dynamic import to support ESM contexts when package.json has type:module
	const { pathToFileURL } = require('url');
	const { resolve } = require('path');
	const href = pathToFileURL(resolve(__dirname, 'toon.ts')).href;
	await (0, eval)('import')(href);
})().catch((e) => {
	console.error(e);
	process.exit(1);
});


