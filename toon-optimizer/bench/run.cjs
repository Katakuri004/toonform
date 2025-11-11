#!/usr/bin/env node
/* Bootstraps ts-node for the benchmark */
try {
	process.env.TS_NODE_TRANSPILE_ONLY = process.env.TS_NODE_TRANSPILE_ONLY || 'true';
	process.env.TS_NODE_COMPILER_OPTIONS =
		process.env.TS_NODE_COMPILER_OPTIONS ||
		JSON.stringify({ module: 'commonjs', moduleResolution: 'node' });
	require('ts-node/register/transpile-only');
} catch (e) {
	console.error('ts-node is required. Install with: npm i -D ts-node typescript');
	process.exit(1);
}
require('./index.ts');


