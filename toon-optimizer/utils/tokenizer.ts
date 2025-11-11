import type { Provider, Tokenizer } from '../types/index';

// Simple, dependency-free tokenizer adapters.
// NOTE: These are estimators. Users can inject accurate tokenizers via the Tokenizer interface.

export class NaiveCharTokenizer implements Tokenizer {
	private avgCharsPerToken: number;
	constructor(avgCharsPerToken = 4) {
		this.avgCharsPerToken = Math.max(1, avgCharsPerToken);
	}
	countTokens(text: string): number {
		// Roughly 4 chars per token for many English corpora; configurable.
		return Math.max(0, Math.ceil((text?.length ?? 0) / this.avgCharsPerToken));
	}
}

export class OpenAITokenizer implements Tokenizer {
	private fallback: Tokenizer;
	constructor() {
		// Tune slightly lower avgCharsPerToken for GPT-4o family heuristics
		this.fallback = new NaiveCharTokenizer(3.6);
	}
	countTokens(text: string, _model?: string): number {
		// Placeholder: Use heuristic. Users may override with real tiktoken-based adapter.
		return this.fallback.countTokens(text);
	}
}

export class AnthropicTokenizer implements Tokenizer {
	private fallback: Tokenizer = new NaiveCharTokenizer(3.8);
	countTokens(text: string, _model?: string): number {
		return this.fallback.countTokens(text);
	}
}

export class GoogleTokenizer implements Tokenizer {
	private fallback: Tokenizer = new NaiveCharTokenizer(3.7);
	countTokens(text: string, _model?: string): number {
		return this.fallback.countTokens(text);
	}
}

export function getDefaultTokenizer(provider: Provider): Tokenizer {
	switch (provider) {
		case 'openai':
			return new OpenAITokenizer();
		case 'anthropic':
			return new AnthropicTokenizer();
		case 'google':
			return new GoogleTokenizer();
		default:
			return new NaiveCharTokenizer();
	}
}


