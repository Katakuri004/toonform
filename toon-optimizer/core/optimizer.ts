import { toTOONText } from './wrapper';
import { analyzeSavings } from './analyzer';
import type { SmartConvertOptions } from '../types/index';
import { decode } from '@toon-format/toon';

export function smartConvert<T = unknown>(data: T, options?: SmartConvertOptions) {
	const autoDetect = options?.autoDetect ?? true;
	const threshold = options?.threshold ?? 0.2; // 20%
	const fallback = options?.fallback ?? 'json';

	const analysis = analyzeSavings(data);

	if (!autoDetect) {
		const toon = toTOONText(data as any, options);
		return { format: 'toon-text' as const, data: toon, analysis };
	}

	const diffPct = analysis.tokens.diffPct;
	const baseRecommended = analysis.recommendation.recommended;
	const meetsThreshold = baseRecommended && diffPct <= -threshold * 100;

	if (meetsThreshold) {
		const toon = toTOONText(data as any, options);
		return { format: 'toon-text' as const, data: toon, analysis };
	}

	// Fallback path
	if (fallback === 'json') {
		return { format: 'json' as const, data, analysis };
	}
	// Fallback to TOON anyway (user choice)
	const toon = toTOONText(data as any, options);
	return { format: 'toon-text' as const, data: toon, analysis };
}

export function restore<T = unknown>(payload: { format: 'json' | 'toon' | 'toon-text'; data: any }): T {
	if (payload.format === 'json') return payload.data as T;
	return decode(payload.data) as T;
}


