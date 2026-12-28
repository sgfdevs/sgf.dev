import { CMS_BACKOFFICE_URL } from '$app/env/private';
import { error, redirect, type RequestHandler } from '@sveltejs/kit';

export const trailingSlash = 'ignore';

export const GET: RequestHandler = ({ route, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' });

	if (url.pathname !== route.id && url.pathname !== route.id + '/') {
		error(404);
	}
	if (!CMS_BACKOFFICE_URL || CMS_BACKOFFICE_URL === url.origin + '/umbraco') {
		error(404);
	}

	redirect(307, CMS_BACKOFFICE_URL, { external: true });
};
