import { defineConfig } from 'tsup';

export default defineConfig([
	{
		entry: {
			index: 'toon-optimizer/index.ts',
			'cli/index': 'toon-optimizer/cli/toon.ts'
		},
		format: ['esm', 'cjs'],
		dts: true,
		sourcemap: true,
		clean: true,
		target: 'node18',
		outDir: 'dist',
		minify: false,
		bundle: true,
		platform: 'node',
		tsconfig: 'tsconfig.json'
	}
]);


