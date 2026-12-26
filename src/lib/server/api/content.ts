import { error } from '@sveltejs/kit';
import { validLink } from '../navigation.ts';
import { cachedContent, type ContentClient } from './cached-content.ts';
import type {
	GetContentItemByPathParams,
	GetContentParams,
	IApiContentResponseModel
} from './generated/delivery.ts';

function hasText(value: unknown): value is string {
	return typeof value === 'string' && value.length > 0;
}

function validId(value: string) {
	return (
		hasText(value) &&
		/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value) &&
		value !== '00000000-0000-0000-0000-000000000000'
	);
}

function validContent(item: IApiContentResponseModel) {
	const route = item?.route;
	if (
		item?.contentType === 'job' ||
		item?.contentType === 'group' ||
		(item?.contentType === 'company' && item.properties?.isSponsor)
	) {
		if (!route?.path || !hasText(item.name)) return false;
	}
	try {
		let date;
		if (item?.contentType === 'job') {
			if (!hasText(item.createDate)) return false;
			date = Temporal.PlainDate.from(item.createDate);
		} else if (item?.contentType === 'event' && item.properties?.date != null) {
			if (!hasText(item.properties.date)) return false;
			date = Temporal.PlainDateTime.from(item.properties.date);
		}
		// Temporal accepts calendars and extended years outside Umbraco's DateTime range.
		if (date && (date.calendarId !== 'iso8601' || date.year < 1 || date.year > 9999)) return false;
	} catch {
		return false;
	}
	return (
		hasText(item?.contentType) &&
		validId(item.id) &&
		validId(route?.startItem?.id) &&
		(route.queryString == null || typeof route.queryString === 'string') &&
		(route.path === null ||
			(hasText(route.path) &&
				route.path.startsWith('/') &&
				validLink(route.path + (route.queryString ?? ''))))
	);
}

export const getPageByPath = cachedContent(
	async ({ delivery }, homeId: string, path: string, params?: GetContentItemByPathParams) => {
		const result = await delivery.getContentItemByPath({ path }, params, {
			headers: { 'Start-Item': homeId }
		});
		if (result.status !== 200) return result;
		const page = result.data;
		if (!validContent(page) || !page.route.path || !hasText(page.name))
			error(502, 'Invalid CMS response');
		if (page.route.startItem.id !== homeId) error(404);
		return { ...result, data: { ...page, name: page.name } };
	}
);

async function readContent({ delivery }: ContentClient, params: GetContentParams) {
	const result = await delivery.getContent(params);
	if (result.status !== 200) return result;
	const page = result.data;
	const { skip = 0, take } = params;
	if (
		!Array.isArray(page?.items) ||
		!Number.isSafeInteger(page.total) ||
		page.total < 0 ||
		(take !== undefined && page.items.length > take) ||
		page.items.length > Math.max(0, page.total - skip) ||
		(!page.items.length && skip < page.total && take !== 0) ||
		!page.items.every(validContent)
	)
		error(502, 'Invalid CMS response');
	return result;
}

export const getContent = cachedContent(readContent);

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
		items.push(...page.items);
		if (items.length >= page.total) return items;
	}
}

export const getSiteSettings = cachedContent(async (client) => {
	const result = await readContent(client, { filter: ['contentType:siteSettings,home'], take: 2 });
	if (result.status !== 200) return result;

	const { items, total } = result.data;
	const home = items.find((item) => item.contentType === 'home');
	const properties = items.find((item) => item.contentType === 'siteSettings')?.properties;
	const siteName = properties?.siteName;
	if (siteName != null && typeof siteName !== 'string') error(502, 'Invalid CMS response');

	// Returning null evicts previously published settings, even during a background refresh.
	if (total !== 2 || !home || home.id !== home.route.startItem.id || !siteName?.trim())
		return { ...result, data: null };

	return {
		...result,
		data: { ...properties, siteName, homeId: home.id, homeUrl: home.route.path || '/' }
	};
});

export function handleContentError(cause: unknown): never {
	if (cause instanceof SyntaxError) error(502, 'Invalid CMS response');
	if (cause instanceof TypeError || cause instanceof DOMException) {
		error(503, 'Content is temporarily unavailable');
	}
	throw cause;
}
