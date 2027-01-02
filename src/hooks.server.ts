import type { Handle } from '@sveltejs/kit/hooks';
import { pageCache, type PageCache } from '#lib/server/page-cache.ts';
import { hasPrivateQuery } from '#lib/server/private-query.ts';

const publicPageTypes = new Set([
	'home',
	'login',
	'register',
	'forgottenPassword',
	'groups',
	'group',
	'leadership',
	'directory',
	'company',
	'job',
	'jobs',
	'page',
	'about',
	'memberProfile'
]);

export const handle: Handle = async ({ event, resolve }) => {
	const { request, url } = event;
	if (
		event.route.id !== '/[...path]' ||
		event.isDataRequest ||
		request.method !== 'GET' ||
		request.headers.has('authorization') ||
		request.headers.has('preview')
	) {
		return resolve(event);
	}

	const page: PageCache = { privateData: false };
	const response = await pageCache.run(page, () => resolve(event));
	const { headers } = response;
	if (
		!page.contentType ||
		response.status !== 200 ||
		!headers.get('content-type')?.startsWith('text/html')
	) {
		return response;
	}

	const canShare = !page.privateData && !headers.has('set-cookie') && !headers.has('cache-control');
	const cacheable =
		canShare &&
		publicPageTypes.has(page.contentType) &&
		!hasPrivateQuery(url) &&
		!url.searchParams.keys().some((key) => /preview/i.test(key));
	if (canShare) {
		headers.set('cache-control', 'max-age=0');
	}
	headers.set(
		'cdn-cache-control',
		cacheable ? 'public, max-age=60, stale-while-revalidate=60' : 'no-store'
	);
	return response;
};
