import { CMS_URL } from '$app/env/private';
import { getUmbracoDeliveryAPI } from './generated/delivery.ts';
import { getDefaultAPI } from './generated/members.ts';

const cmsFetch: typeof fetch = async (path, options) => {
	const timeout = AbortSignal.timeout(10_000);
	const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

	const response = await fetch(`${CMS_URL}${path}`, { ...options, signal, redirect: 'error' });

	// Orval parses nonempty bodies as JSON, even for bodyless errors served as HTML by a proxy.
	if ([401, 403, 404, 408, 429].includes(response.status) || response.status >= 500) {
		await response.body?.cancel();
		return new Response(null, response);
	}
	return response;
};

export function contentClient(onResponse: (response: Response) => void) {
	const request: typeof fetch = async (path, options) => {
		const response = await cmsFetch(path, options);
		onResponse(response);
		return response;
	};
	return { delivery: getUmbracoDeliveryAPI(request), members: getDefaultAPI(request) };
}

export const members = getDefaultAPI(cmsFetch);
