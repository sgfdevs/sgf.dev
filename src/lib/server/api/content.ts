import { error } from '@sveltejs/kit';
import { delivery } from './client';
import { cachedContent } from './cached-content';
import type { GetContentItemByPathParams, GetContentParams } from './generated/delivery';

export const getPageByPath = cachedContent((path: string, params?: GetContentItemByPathParams) =>
	delivery.getContentItemByPath({ path }, params, { headers: { 'Start-Item': 'home' } })
);

export const getContent = cachedContent((params: GetContentParams) => delivery.getContent(params));

export const getSiteSettings = cachedContent(async () => {
	const result = await delivery.getContent({ filter: ['contentType:siteSettings'], take: 1 });
	if (result.status !== 200) return result;

	// Umbraco can return an empty collection while its content index starts up.
	if (result.data.total === 0) error(503, 'Site settings are temporarily unavailable');

	const settings = result.data.items[0];
	if (result.data.total !== 1 || settings?.contentType !== 'siteSettings') {
		error(502, 'Invalid site settings');
	}

	const siteName = settings.properties?.siteName?.trim();
	if (!siteName) error(502, 'Invalid site settings');

	return { ...result, data: { ...settings.properties, siteName } };
});

export function handleContentError(cause: unknown): never {
	if (cause instanceof SyntaxError) error(502, 'Invalid CMS response');
	if (cause instanceof TypeError || cause instanceof DOMException) {
		error(503, 'Content is temporarily unavailable');
	}
	throw cause;
}
