import { defineEnvVars } from '@sveltejs/kit/env';

function origin(name: string, value = 'http://127.0.0.1:15084') {
	const url = new URL(value);
	if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
		throw new Error(`${name} must be an HTTP or HTTPS origin`);
	}
	return url.origin;
}

export function cmsOrigin(value?: string) {
	return origin('CMS_URL', value);
}

export const variables = defineEnvVars({
	CMS_URL: { schema: cmsOrigin },
	MEDIA_URL: { schema: (value) => origin('MEDIA_URL', value) }
});
