import { toTOON } from '../core/encoder';
import type { ConvertOptions } from '../types/index';

export interface VercelAIHelperOptions extends ConvertOptions {}

export function prepareVercelAIInput(data: unknown, opts?: VercelAIHelperOptions) {
	// Converts data to TOON for use as part of prompt/input payloads
	return toTOON(data as any, opts);
}


