import { defineEnvVars } from '@sveltejs/kit/env';

export function cmsOrigin(value = 'http://127.0.0.1:15084') {
	const url = new URL(value);
	if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
		throw new Error('CMS_URL must be an HTTP or HTTPS origin');
	}
	return url.origin;
}

function backofficeUrl(value?: string) {
	if (!value) {
		return null;
	}

	const url = URL.parse(value);
	if (url?.protocol !== 'https:') {
		return null;
	}

	const destination = url.origin + '/umbraco';
	return value === destination || value === destination + '/' ? destination : null;
}

export const variables = defineEnvVars({
	ORIGIN: { schema: (value?: string) => value },
	CMS_URL: { schema: cmsOrigin },
	CMS_BACKOFFICE_URL: { schema: backofficeUrl },
	SEARCH_INDEXING_ENABLED: { schema: (value?: string) => value?.toLowerCase() === 'true' }
});
