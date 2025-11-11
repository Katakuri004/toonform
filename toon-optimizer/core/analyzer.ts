import type { CostOptions, Recommendation, Savings, StructureSummary, TokenSummary } from '../types/index';
import { NaiveCharTokenizer } from '../utils/tokenizer';
import { encode } from '@toon-format/toon';
import { analyzeStructure } from './heuristics';
import { calculateCostFromTokens } from '../utils/cost';

export interface AnalyzeOptions {
	// Optional tokenizer for analysis; default is naive estimator.
	tokenizer?: { countTokens(text: string, model?: string): number };
	model?: string;
	cost?: Partial<CostOptions>;
	conciseSummary?: boolean;
}

export function analyzeSavings(data: unknown, opts?: AnalyzeOptions): Savings {
	const tokenizer = opts?.tokenizer ?? new NaiveCharTokenizer();
	const model = opts?.model;

	// JSON path
	const jsonString = JSON.stringify(data);
	const jsonTokens = tokenizer.countTokens(jsonString, model);

	// TOON path (textual)
	const toonString = encode(data as any);
	const toonTokens = tokenizer.countTokens(toonString, model);

	const structure = analyzeStructure(data);
	const tokens = summarizeTokens(jsonTokens, toonTokens);
	const recommendation = buildRecommendation(structure, tokens);
	const costOptions: CostOptions = {
		provider: opts?.cost?.provider ?? 'openai',
		model: opts?.cost?.model ?? model ?? 'gpt-4o-mini'
	};
	if (opts?.cost?.pricing) {
		(costOptions as any).pricing = opts.cost.pricing;
	}
	const cost = calculateCostFromTokens(jsonTokens, toonTokens, costOptions);

	const result = {
		tokens,
		cost,
		structure,
		recommendation
	};
	// When conciseSummary is requested, attach a one-liner for CI logs
	if (opts?.conciseSummary) {
		// @ts-ignore add non-typed field for convenience
		(result as any).summary = formatConciseSummary(structure, tokens, result.cost, recommendation);
	}
	return result as any;
}

function summarizeTokens(jsonTokens: number, toonTokens: number): TokenSummary {
	const diff = toonTokens - jsonTokens;
	const diffPct = jsonTokens === 0 ? 0 : (diff / jsonTokens) * 100;
	return {
		jsonTokens,
		toonTokens,
		tokenDiff: diff,
		diffPct
	};
}

function buildRecommendation(structure: StructureSummary, tokens: TokenSummary): Recommendation {
	const suggestions: string[] = [];
	let recommended = tokens.tokenDiff < 0 && structure.verdict === 'tabular';
	let reason: string;

	if (structure.verdict !== 'tabular') {
		recommended = false;
		if (structure.verdict === 'deeply_nested') {
			const exceeded = structure.exceededBy ?? Math.max(0, structure.maxDepth - 3);
			reason = `Deep nesting detected (depth ${structure.maxDepth}, exceeded by ${exceeded}). TOON adds overhead.`;
			suggestions.push('Flatten nested arrays or split payloads before converting.');
			suggestions.push('Extract nested collections to top-level arrays and link by IDs.');
		} else if (structure.verdict === 'non_tabular') {
			reason = 'Data is not a tabular array of objects.';
			suggestions.push('TOON works best for arrays of objects with consistent keys.');
		} else {
			reason = 'Row key consistency below threshold for TOON.';
			suggestions.push('Normalize object keys across rows before converting.');
		}
	} else if (tokens.tokenDiff >= 0) {
		recommended = false;
		const pct = tokens.diffPct.toFixed(1);
		reason = `TOON uses ${pct}% more tokens than JSON.`;
		suggestions.push('Keep JSON for this payload or flatten nested fields.');
	} else {
		const pct = Math.abs(tokens.diffPct).toFixed(1);
		reason = `TOON reduces tokens by ${pct}%.`;
		suggestions.push('Proceed with TOON conversion for lower token usage.');
	}

	const alternatives = buildAlternatives(structure);
	const rec: Recommendation = { recommended, reason, suggestions };
	if (alternatives) (rec as any).alternatives = alternatives;
	return rec;
}

function formatConciseSummary(
	structure: StructureSummary,
	tokens: TokenSummary,
	cost: ReturnType<typeof calculateCostFromTokens>,
	rec: Recommendation
): string {
	const dir = tokens.tokenDiff < 0 ? 'saves' : 'adds';
	const pct = Math.abs(tokens.diffPct).toFixed(1);
	const per1M = cost.per1M.differenceFormatted;
	const depthPart =
		structure.verdict === 'deeply_nested'
			? ` (depth ${structure.maxDepth} > ${structure.depthThreshold})`
			: '';
	const action = rec.recommended ? 'convert to TOON' : 'keep JSON';
	return `TOON ${dir} ${pct}% tokens (${per1M} per 1M)${depthPart}: ${action}.`;
}

function buildAlternatives(structure: StructureSummary): Recommendation['alternatives'] {
	if (structure.verdict === 'deeply_nested' || structure.verdict === 'mixed') {
		const example = {
			insteadOf: 'company.departments[].teams[].members[]',
			use: {
				companies: [{ id: 'companyId', name: 'Acme' }],
				departments: [{ id: 'deptId', companyId: 'companyId', name: 'Engineering' }],
				teams: [{ id: 'teamId', deptId: 'deptId', name: 'Platform' }],
				members: [{ id: 'memberId', teamId: 'teamId', name: 'Alice' }]
			}
		};
		return {
			currentStructure: `Deeply nested (depth ${structure.maxDepth})`,
			suggestedStructure: 'Flat arrays with references (IDs linking relations)',
			exampleRefactoring: example,
			potentialSavings: '40–50% possible if arrays become tabular'
		};
	}
	return undefined;
}


