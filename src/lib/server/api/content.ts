import { error } from '@sveltejs/kit';
import { delivery } from './client';
import { cachedContent } from './cached-content';
import type {
	GetContentItemByPathParams,
	GetContentParams,
	IApiContentResponseModel
} from './generated/delivery';

export const getPageByPath = cachedContent((path: string, params?: GetContentItemByPathParams) =>
	delivery.getContentItemByPath({ path }, params, { headers: { 'Start-Item': 'home' } })
);

export const getContent = cachedContent((params: GetContentParams) => delivery.getContent(params));

export async function getCollection(params: GetContentParams) {
	const items: IApiContentResponseModel[] = [];
	while (true) {
		const result = await getContent({
			sort: ['sortOrder:asc'],
			...params,
			skip: items.length,
			take: 100
		}).catch(handleContentError);
		if (result.status !== 200) error(503, 'Content is temporarily unavailable');
		const page = result.data;
		if (!Array.isArray(page?.items) || !Number.isInteger(page.total) || page.total < 0)
			error(502, 'Invalid CMS response');
		items.push(...page.items);
		if (items.length >= page.total) return items;
		if (!page.items.length) error(502, 'Invalid CMS response');
	}
}

export const getSiteSettings = cachedContent(async () => {
	const result = await delivery.getContent({ filter: ['contentType:siteSettings,home'], take: 2 });
	if (result.status !== 200) return result;

	const { items, total } = result.data;
	const settings = items.filter((item) => item.contentType === 'siteSettings');
	const properties = settings[0]?.properties;
	const siteName = properties?.siteName;

	// Returning null evicts previously published settings, even during a background refresh.
	if (total > items.length || settings.length !== 1 || !siteName?.trim()) {
		return { ...result, data: null };
	}

	const homeUrl = items.find((item) => item.contentType === 'home')?.route.path || '/';
	return { ...result, data: { ...properties, siteName, homeUrl } };
});

export function handleContentError(cause: unknown): never {
	if (cause instanceof SyntaxError) error(502, 'Invalid CMS response');
	if (cause instanceof TypeError || cause instanceof DOMException) {
		error(503, 'Content is temporarily unavailable');
	}
	throw cause;
}
