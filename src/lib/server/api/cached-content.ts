import { error, isHttpError } from '@sveltejs/kit';
import { ZodError } from 'zod';
import { cached } from '../cache.ts';
import { contentClient } from './client.ts';

type ContentResult = Pick<Response, 'status' | 'headers'> & { data: unknown; cacheable?: boolean };
type InvalidResult = Pick<Response, 'status' | 'headers'> & { cause: unknown };
export type ContentClient = ReturnType<typeof contentClient>;

function contentCachePolicy(result: ContentResult | InvalidResult) {
	const { status, headers } = result;
	if (status >= 500 || status === 408 || status === 429) {
		return 'retry';
	}
	if (status !== 200 || headers.has('set-cookie')) {
		return 'discard';
	}

	const control = headers.get('cache-control')?.toLowerCase() ?? '';
	if (['private', 'no-store', 'no-cache'].some((directive) => control.includes(directive))) {
		return 'discard';
	}
	if ('cause' in result) {
		return isHttpError(result.cause, 404) ? 'discard' : 'retry';
	}
	return result.data == null || result.cacheable === false ? 'discard' : 'store';
}

export function cachedContent<Args extends unknown[], T extends ContentResult>(
	load: (client: ContentClient, ...args: Args) => Promise<T>
) {
	async function read(...args: Args) {
		let response: Response | undefined;
		// Orval can throw while parsing the body, before returning the response headers.
		const client = contentClient((res) => {
			response = res;
		});
		try {
			return await load(client, ...args);
		} catch (cause) {
			if (!response) {
				throw cause;
			}
			return { status: response.status, headers: response.headers, cause };
		}
	}

	const cachedRead = cached(read, { policy: contentCachePolicy });
	return async (...args: Args): Promise<T> => {
		const result = await cachedRead(...args);
		if ('cause' in result) {
			if (result.cause instanceof SyntaxError || result.cause instanceof ZodError) {
				error(502, 'Invalid CMS response');
			}
			throw result.cause;
		}
		return { ...result, data: structuredClone(result.data), headers: new Headers(result.headers) };
	};
}
