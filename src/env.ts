import { defineEnvVars } from '@sveltejs/kit/env';

export function cmsOrigin(value = 'http://127.0.0.1:15084') {
	const url = new URL(value);
	if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
		throw new Error('CMS_URL must be an HTTP or HTTPS origin');
	}
	return url.origin;
}

export const variables = defineEnvVars({
	CMS_URL: { schema: cmsOrigin },
	SEARCH_INDEXING_ENABLED: { schema: (value?: string) => value?.toLowerCase() === 'true' }
});
