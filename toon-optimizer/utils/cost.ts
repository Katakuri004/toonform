import type { CostOptions, Pricing, CostBreakdown, CostFigure } from '../types/index';
import { getDefaultTokenizer } from './tokenizer';
import { encode } from '@toon-format/toon';

const DEFAULT_PRICING: Record<string, Pricing> = {
	// per 1M tokens cost defaults (illustrative; users should override)
	'openai:gpt-4o': { input: 5, output: 15 },
	'openai:gpt-4o-mini': { input: 0.15, output: 0.6 },
	'anthropic:claude-3-5-sonnet': { input: 3, output: 15 },
	'google:gemini-1.5-pro': { input: 1.25, output: 5 }
};

function formatUsd(value: number): string {
	const abs = Math.abs(value);
	const decimals = abs < 0.0001 ? 6 : abs < 0.01 ? 5 : 4;
	const formatted = value.toFixed(decimals);
	return `$${formatted}`;
}

function buildFigure(tokensJson: number, tokensToon: number, pricing: Pricing, scale: number): CostFigure {
	const jsonCost = (tokensJson * scale / 1_000_000) * pricing.input;
	const toonCost = (tokensToon * scale / 1_000_000) * pricing.input;
	const diff = toonCost - jsonCost;
	return {
		json: jsonCost,
		toon: toonCost,
		difference: diff,
		jsonFormatted: formatUsd(jsonCost),
		toonFormatted: formatUsd(toonCost),
		differenceFormatted: formatUsd(diff)
	};
}

export function calculateCostFromTokens(jsonTokens: number, toonTokens: number, opts: CostOptions): CostBreakdown {
	const pricing = opts.pricing ?? DEFAULT_PRICING[`${opts.provider}:${opts.model}`] ?? { input: 1, output: 1 };
	const perRequest = buildFigure(jsonTokens, toonTokens, pricing, 1);
	const per1K = buildFigure(jsonTokens, toonTokens, pricing, 1000);
	const per100K = buildFigure(jsonTokens, toonTokens, pricing, 100_000);
	const per1M = buildFigure(jsonTokens, toonTokens, pricing, 1_000_000);
	const centsPerRequest = `${((perRequest.difference) * 100).toFixed(4)}¢`;
	return {
		pricing,
		perRequest,
		per1K,
		per1M,
		per100K,
		normalized: {
			centsPerRequest,
			per100K: per100K.differenceFormatted
		}
	};
}

export function calculateCost(data: unknown, opts: CostOptions) {
	const tokenizer = opts.tokenizer ?? getDefaultTokenizer(opts.provider);
	const key = `${opts.provider}:${opts.model}`;
	const pricing: Pricing = opts.pricing ?? DEFAULT_PRICING[key] ?? { input: 1, output: 1 };

	const jsonStr = JSON.stringify(data);
	const jsonTokens = tokenizer.countTokens(jsonStr, opts.model);

	const toonStr = encode(data as any);
	const toonTokens = tokenizer.countTokens(toonStr, opts.model);

	return {
		pricing,
		perRequest: buildFigure(jsonTokens, toonTokens, pricing, 1),
		per1K: buildFigure(jsonTokens, toonTokens, pricing, 1000),
		per1M: buildFigure(jsonTokens, toonTokens, pricing, 1_000_000)
	};
}


