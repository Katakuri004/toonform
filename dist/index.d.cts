type Provider = 'openai' | 'anthropic' | 'google';
interface Tokenizer {
    countTokens(text: string, model?: string): number;
}
interface Pricing {
    input: number;
    output: number;
}
interface ConvertOptions {
    schema?: any;
    validate?: boolean;
    limits?: Limits;
}
interface SmartConvertOptions extends ConvertOptions {
    autoDetect?: boolean;
    threshold?: number;
    fallback?: 'json' | 'toon';
}
interface Limits {
    maxInputBytes?: number;
    maxDepth?: number;
    maxArrayLength?: number;
    maxObjectKeys?: number;
    maxKeyLength?: number;
    maxStringLength?: number;
    maxDistinctKeys?: number;
}
interface CostOptions {
    provider: Provider;
    model: string;
    pricing?: Pricing;
    tokenizer?: Tokenizer;
}
interface TokenSummary {
    jsonTokens: number;
    toonTokens: number;
    tokenDiff: number;
    diffPct: number;
}
interface CostFigure {
    json: number;
    toon: number;
    difference: number;
    jsonFormatted: string;
    toonFormatted: string;
    differenceFormatted: string;
}
interface CostBreakdown {
    pricing: Pricing;
    perRequest: CostFigure;
    per1K: CostFigure;
    per1M: CostFigure;
    per100K?: CostFigure;
    normalized?: {
        centsPerRequest: string;
        per100K: string;
    };
}
interface StructureSummary {
    maxDepth: number;
    arrayCount: number;
    rowCount: number;
    keyConsistency: number;
    verdict: 'tabular' | 'deeply_nested' | 'non_tabular' | 'mixed';
    reason: string;
    depthThreshold?: number;
    exceededBy?: number;
}
interface Recommendation {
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
interface Savings {
    tokens: TokenSummary;
    cost: CostBreakdown;
    structure: StructureSummary;
    recommendation: Recommendation;
}
interface TOONDocument {
    t: 'TOON1';
    k: string[];
    v: unknown;
}

declare function toTOONText(data: unknown, _opts?: ConvertOptions): string;
declare function fromTOONText(toonText: string): unknown;

interface AnalyzeOptions {
    tokenizer?: {
        countTokens(text: string, model?: string): number;
    };
    model?: string;
    cost?: Partial<CostOptions>;
    conciseSummary?: boolean;
}
declare function analyzeSavings(data: unknown, opts?: AnalyzeOptions): Savings;

declare function smartConvert<T = unknown>(data: T, options?: SmartConvertOptions): {
    format: "toon-text";
    data: string;
    analysis: Savings;
} | {
    format: "json";
    data: T;
    analysis: Savings;
};
declare function restore<T = unknown>(payload: {
    format: 'json' | 'toon' | 'toon-text';
    data: any;
}): T;

type Row = Record<string, unknown>;
interface StreamTOONOptions extends ConvertOptions {
    columns?: string[];
    headerName?: string;
    perChunk?: number;
}
/**
 * Stream textual TOON for arrays of objects with consistent keys.
 * Output example:
 * rows[2]{id,name}:
 *   1,Alice
 *   2,Bob
 */
declare function streamTOON(source: Iterable<Row> | AsyncIterable<Row>, opts?: StreamTOONOptions): any;

declare class NaiveCharTokenizer implements Tokenizer {
    private avgCharsPerToken;
    constructor(avgCharsPerToken?: number);
    countTokens(text: string): number;
}
declare class OpenAITokenizer implements Tokenizer {
    private fallback;
    constructor();
    countTokens(text: string, _model?: string): number;
}
declare class AnthropicTokenizer implements Tokenizer {
    private fallback;
    countTokens(text: string, _model?: string): number;
}
declare class GoogleTokenizer implements Tokenizer {
    private fallback;
    countTokens(text: string, _model?: string): number;
}
declare function getDefaultTokenizer(provider: Provider): Tokenizer;

export { AnthropicTokenizer, type ConvertOptions, type CostOptions, GoogleTokenizer, NaiveCharTokenizer, OpenAITokenizer, type Provider, type Savings, type SmartConvertOptions, type TOONDocument, type Tokenizer, analyzeSavings, fromTOONText as fromTOON, getDefaultTokenizer, restore, smartConvert, streamTOON, toTOONText as toTOON };
