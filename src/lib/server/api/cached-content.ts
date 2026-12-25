import { cached } from '../cache.ts';

type ContentResult = Pick<Response, 'status' | 'headers'> & { data: unknown };

function contentCachePolicy({ status, headers }: Pick<Response, 'status' | 'headers'>) {
	if (status >= 500 || status === 408 || status === 429) return 'retry';
	if (status !== 200 || headers.has('set-cookie')) return 'discard';

	const control = headers.get('cache-control')?.toLowerCase() ?? '';
	return ['private', 'no-store', 'no-cache'].some((directive) => control.includes(directive))
		? 'discard'
		: 'store';
}

export function cachedContent<Args extends unknown[], T extends ContentResult>(
	load: (...args: Args) => Promise<T>
) {
	const cachedRead = cached(load, { policy: contentCachePolicy });
	return async (...args: Args): Promise<T> => {
		const result = await cachedRead(...args);
		return { ...result, data: structuredClone(result.data), headers: new Headers(result.headers) };
	};
}
