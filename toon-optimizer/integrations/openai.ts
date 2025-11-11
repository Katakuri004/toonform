import { toTOON } from '../core/encoder';
import type { ConvertOptions } from '../types/index';

export interface OpenAIHelperOptions extends ConvertOptions {
	useTOON?: boolean;
}

export function buildOpenAIJsonBody(prompt: unknown, opts?: OpenAIHelperOptions) {
	if (opts?.useTOON) {
		const toon = toTOON(prompt as any, opts);
		return { input_format: 'toon', prompt: toon };
	}
	return { input_format: 'json', prompt };
}


