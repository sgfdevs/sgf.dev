import type { Handle } from '@sveltejs/kit/hooks';
import { pageCache, type PageCache } from '#lib/server/page-cache.ts';

function cloudflarePolicy(contentType: string, url: URL) {
	if (url.search) {
		if (contentType !== 'directory') {
			return;
		}
		for (const [name, value] of url.searchParams) {
			if (name !== 'skills' || !/^\d+(,\d+)*$/.test(value)) {
				return;
			}
		}
	}

	switch (contentType) {
		case 'home':
		case 'groups':
		case 'group':
		case 'leadership':
			return 'public, max-age=15, must-revalidate';
		case 'directory':
		case 'company':
		case 'job':
		case 'jobs':
		case 'page':
		case 'about':
		case 'memberProfile':
			return 'public, max-age=60, stale-while-revalidate=60';
	}
}

export const handle: Handle = async ({ event, resolve }) => {
	const { request, url } = event;
	if (
		event.route.id !== '/[...path]' ||
		event.isDataRequest ||
		request.method !== 'GET' ||
		request.headers.has('cookie') ||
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
		page.privateData ||
		response.status !== 200 ||
		!headers.get('content-type')?.startsWith('text/html') ||
		headers.has('set-cookie') ||
		headers.has('cache-control')
	) {
		return response;
	}

	headers.set('cache-control', 'max-age=0');
	const policy = cloudflarePolicy(page.contentType, url);
	headers.set('cloudflare-cdn-cache-control', policy ?? 'no-store');
	return response;
};
