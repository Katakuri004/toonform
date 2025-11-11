import { smartConvert } from '../core/optimizer';
import type { SmartConvertOptions } from '../types/index';

export interface TOONFormatterOptions extends SmartConvertOptions {}

export class TOONFormatter {
	private options: TOONFormatterOptions;
	constructor(options?: TOONFormatterOptions) {
		this.options = options ?? {};
	}
	format(input: unknown) {
		return smartConvert(input, this.options);
	}
}


