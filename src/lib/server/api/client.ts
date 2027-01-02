import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { checkPageDependency } from '../page-cache.ts';
import { getUmbracoDeliveryAPI } from './generated/delivery.ts';
import { getDefaultAPI } from './generated/members.ts';

function cmsFetch(onResponse: (response: Response) => void): typeof fetch {
	return async (path, options) => {
		const timeout = AbortSignal.timeout(10_000);
		const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

		const response = await fetch(`${CMS_URL}${path}`, { ...options, signal, redirect: 'manual' });
		onResponse(response);

		if (!response.ok) {
			await response.body?.cancel();
			return new Response(null, response);
		}

		// Orval skips schema validation for non-JSON responses.
		if (options?.method === 'GET' && response.status === 200) {
			const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
			if (type !== 'application/json' && type !== 'text/json' && !type?.endsWith('+json')) {
				await response.body?.cancel();
				error(502, 'Invalid CMS response');
			}
		}
		return response;
	};
}

export function contentClient(onResponse: (response: Response) => void) {
	const request = cmsFetch(onResponse);
	return { delivery: getUmbracoDeliveryAPI(request), members: getDefaultAPI(request) };
}

export const members = getDefaultAPI(cmsFetch((response) => checkPageDependency(response.headers)));
