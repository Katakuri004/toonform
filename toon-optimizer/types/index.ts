// Public types for TOON Optimizer
export type Provider = 'openai' | 'anthropic' | 'google';

export interface Tokenizer {
	countTokens(text: string, model?: string): number;
}

export interface Pricing {
	// Price per 1M tokens
	input: number;
	output: number;
}

export interface ConvertOptions {
	// Optional Zod schema. Declared as any to avoid hard dependency in core.
	schema?: any;
	validate?: boolean;
	limits?: Limits;
}

export interface SmartConvertOptions extends ConvertOptions {
	autoDetect?: boolean;
	threshold?: number; // 0..1
	fallback?: 'json' | 'toon';
}

export interface Limits {
	// Global size/depth and structural caps to resist DoS and malformed inputs
	maxInputBytes?: number; // approximate via JSON.stringify length
	maxDepth?: number; // default 128
	maxArrayLength?: number; // default 1_000_000
	maxObjectKeys?: number; // per object, default 100_000
	maxKeyLength?: number; // default 1_024
	maxStringLength?: number; // default 10_000_000
	maxDistinctKeys?: number; // dictionary size cap, default 1_000_000
}

export interface CostOptions {
	provider: Provider;
	model: string;
	pricing?: Pricing;
	tokenizer?: Tokenizer;
}

export interface TokenSummary {
	jsonTokens: number;
	toonTokens: number;
	tokenDiff: number;
	diffPct: number;
}

export interface CostFigure {
	json: number;
	toon: number;
	difference: number;
	jsonFormatted: string;
	toonFormatted: string;
	differenceFormatted: string;
}

export interface CostBreakdown {
	pricing: Pricing;
	perRequest: CostFigure;
	per1K: CostFigure;
	per1M: CostFigure;
	per100K?: CostFigure;
	normalized?: {
		centsPerRequest: string; // e.g. '0.0072¢'
		per100K: string; // formatted diff per 100K
	};
}

export interface StructureSummary {
	maxDepth: number;
	arrayCount: number;
	rowCount: number;
	keyConsistency: number;
	verdict: 'tabular' | 'deeply_nested' | 'non_tabular' | 'mixed';
	reason: string;
	depthThreshold?: number;
	exceededBy?: number;
}

export interface Recommendation {
	recommended: boolean;
	reason: string;
	suggestions: string[];
	alternatives?: {
		currentStructure: string;
		suggestedStructure: string;
		exampleRefactoring: {
			insteadOf: string;
			use: Record<string, unknown>;
		};
		potentialSavings?: string;
	};
}

export interface Savings {
	tokens: TokenSummary;
	cost: CostBreakdown;
	structure: StructureSummary;
	recommendation: Recommendation;
}

// Internal TOON representation shape (v1)
export interface TOONDocument {
	t: 'TOON1';
	// Key dictionary used across the document. Index is the position in the array.
	k: string[];
	// Encoded value
	v: unknown;
}

export interface EncoderStats {
	totalKeys: number;
}


