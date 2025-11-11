import { encode, decode } from '@toon-format/toon';
import type { ConvertOptions } from '../types/index';

export function toTOONText(data: unknown, _opts?: ConvertOptions): string {
	// Encoding is delegated to official package (text output).
	return encode(data as any);
}

export function fromTOONText(toonText: string): unknown {
	return decode(toonText);
}


