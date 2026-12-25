import { CMS_URL } from '$app/env/private';
import { getUmbracoDeliveryAPI } from './generated/delivery';

const cmsFetch: typeof fetch = (path, options) => {
	const timeout = AbortSignal.timeout(10_000);
	const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

	return fetch(`${CMS_URL}${path}`, { ...options, signal, redirect: 'error' });
};

export const delivery = getUmbracoDeliveryAPI(cmsFetch);
