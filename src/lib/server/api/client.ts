import { CMS_URL } from '$app/env/private';
import { getUmbracoDeliveryAPI } from './generated/delivery';
import { getDefaultAPI } from './generated/members';

const cmsFetch: typeof fetch = async (path, options) => {
	const timeout = AbortSignal.timeout(10_000);
	const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

	const response = await fetch(`${CMS_URL}${path}`, { ...options, signal, redirect: 'error' });

	// Orval parses nonempty bodies as JSON, even for bodyless errors served as HTML by a proxy.
	if ([401, 403, 404].includes(response.status)) {
		await response.body?.cancel();
		return new Response(null, response);
	}
	return response;
};

export const delivery = getUmbracoDeliveryAPI(cmsFetch);
export const members = getDefaultAPI(cmsFetch);
