import type { Request, Response, NextFunction } from 'express';
import { smartConvert, restore } from '../core/optimizer';
import type { SmartConvertOptions } from '../types/index';

export interface ToonMiddlewareOptions extends SmartConvertOptions {
	autoConvert?: boolean;
	paths?: string[];
}

function matchPath(pathname: string, patterns?: string[]): boolean {
	if (!patterns || patterns.length === 0) return true;
	return patterns.some((p) => {
		if (p.endsWith('*')) {
			const base = p.slice(0, -1);
			return pathname.startsWith(base);
		}
		return pathname === p;
	});
}

export function toonMiddleware(opts?: ToonMiddlewareOptions) {
	const autoConvert = opts?.autoConvert ?? true;
	return function toonMw(req: Request, res: Response, next: NextFunction) {
		if (!matchPath(req.path, opts?.paths)) return next();
		// Respect Accept header: allow text/plain or generic
		const accept = (req.headers['accept'] || '') as string;
		const acceptsText = accept.includes('text/plain') || accept === '*/*' || accept === '';
		if (!acceptsText) return next();
		const originalJson = res.json.bind(res);
		res.json = function (body: any) {
			if (autoConvert) {
				// Optional size cap before conversion
				try {
					const approx = JSON.stringify(body)?.length ?? 0;
					if (opts?.limits?.maxInputBytes && approx > opts.limits.maxInputBytes) {
						// Skip conversion if body is too large; fall back to JSON
						return originalJson(body);
					}
				} catch {
					// If body is not stringify-able, do not convert
					return originalJson(body);
				}
				const converted = smartConvert(body, opts);
				if (converted.format === 'toon-text') {
					res.setHeader('X-TOON', '1');
					res.setHeader('Content-Type', 'text/plain; charset=utf-8');
					return res.send(converted.data);
				}
				return originalJson(body);
			}
			return originalJson(body);
		} as any;
		return next();
	};
}

export function toonResponseRestore<T = unknown>(payload: { format: 'json' | 'toon'; data: any }): T {
	return restore<T>(payload);
}


