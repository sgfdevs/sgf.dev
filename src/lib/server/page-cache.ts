import { AsyncLocalStorage } from 'node:async_hooks';

export type PageCache = {
	contentType?: string;
	privateData: boolean;
};

export const pageCache = new AsyncLocalStorage<PageCache>();

export function allowsSharedCache(headers: Headers) {
	const control = headers.get('cache-control')?.toLowerCase() ?? '';
	return (
		!headers.has('set-cookie') &&
		!['private', 'no-store', 'no-cache'].some((directive) => control.includes(directive))
	);
}

export function checkPageDependency(headers: Headers) {
	const page = pageCache.getStore();
	if (page && !allowsSharedCache(headers)) {
		page.privateData = true;
	}
}
