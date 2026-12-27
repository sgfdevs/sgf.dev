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

function optionalText(value: unknown) {
	return value == null || typeof value === 'string';
}

function validId(value: string) {
	return (
		hasText(value) &&
		/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value) &&
		value !== '00000000-0000-0000-0000-000000000000'
	);
}

function canCache(item: IApiContentResponseModel) {
	return (
		item.contentType !== 'leadership' &&
		item.contentType !== 'group' &&
		item.contentType !== 'presentation'
	);
}

function validContent(item: IApiContentResponseModel) {
	const route = item?.route;
	if (
		item?.contentType === 'job' ||
		item?.contentType === 'group' ||
		(item?.contentType === 'company' && item.properties?.isSponsor)
	) {
		if (!route?.path || !hasText(item.name)) {
			return false;
		}
	}
	try {
		let date;
		if (item?.contentType === 'job') {
			if (!hasText(item.createDate)) {
				return false;
			}
			date = Temporal.PlainDate.from(item.createDate);
		} else if (item?.contentType === 'event' && item.properties?.date != null) {
			if (!hasText(item.properties.date)) {
				return false;
			}
			date = Temporal.PlainDateTime.from(item.properties.date);
		}
		// Temporal accepts calendars and extended years outside Umbraco's DateTime range.
		if (date && (date.calendarId !== 'iso8601' || date.year < 1 || date.year > 9999)) {
			return false;
		}
	} catch {
		return false;
	}
	return (
		hasText(item?.contentType) &&
		validId(item.id) &&
		validId(route?.startItem?.id) &&
		optionalText(route.queryString) &&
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
		if (result.status !== 200) {
			return result;
		}
		const page = result.data;
		const rootId = page?.route?.startItem?.id;
		if (validId(rootId) && rootId !== homeId) {
			error(404);
		}
		if (!validContent(page) || !page.route.path || !hasText(page.name)) {
			error(502, 'Invalid CMS response');
		}
		return { ...result, cacheable: canCache(page), data: { ...page, name: page.name } };
	}
);

const eventPresentationsPrefix = 'eventPresentations:';

type ContentQuery = GetContentParams & { cache?: 'no-store' };

export function devNightPresentationQuery(eventId: string): ContentQuery {
	return {
		fetch: `children:${eventId}`,
		filter: ['contentType:presentation'],
		fields: 'properties[group,presenters,meetupURL]'
	};
}

export function groupPresentationBatchQuery(eventIds: string[]): ContentQuery {
	return {
		fetch: `${eventPresentationsPrefix}${eventIds.join(',')}`,
		filter: ['contentType:presentation'],
		fields: 'properties[group,presenters]',
		cache: 'no-store'
	};
}

async function readContent({ delivery }: ContentClient, { cache, ...params }: ContentQuery) {
	const result = await delivery.getContent(params);
	if (result.status !== 200) {
		return result;
	}

	const page = result.data;
	if (!Array.isArray(page?.items) || !Number.isSafeInteger(page.total) || page.total < 0) {
		error(502, 'Invalid CMS response');
	}

	const { skip = 0, take } = params;
	const remaining = Math.max(0, page.total - skip);
	const count = page.items.length;
	const exceedsRequestedSize = take !== undefined && count > take;
	const stalled = count === 0 && remaining > 0 && take !== 0;

	if (count > remaining || exceedsRequestedSize || stalled) {
		error(502, 'Invalid CMS response');
	}

	if (!page.items.every(validContent)) {
		error(502, 'Invalid CMS response');
	}
	if (
		params.fetch?.startsWith(eventPresentationsPrefix) &&
		page.items.some((item) => item.contentType !== 'presentation')
	) {
		error(502, 'Invalid CMS response');
	}
	return { ...result, cacheable: cache !== 'no-store' && page.items.every(canCache) };
}

export const getContent = cachedContent(readContent);

export async function getCollection(params: ContentQuery) {
	const items: IApiContentResponseModel[] = [];
	while (true) {
		const result = await getContent({
			sort: ['sortOrder:asc'],
			...params,
			skip: items.length,
			take: 100
		}).catch(handleContentError);
		if (result.status !== 200) {
			error(503, 'Content is temporarily unavailable');
		}
		const page = result.data;
		items.push(...page.items);
		if (items.length >= page.total) {
			return items;
		}
	}
}

export const getSiteSettings = cachedContent(async (client) => {
	const result = await readContent(client, { filter: ['contentType:siteSettings,home'], take: 2 });
	if (result.status !== 200) {
		return result;
	}

	const { items, total } = result.data;
	const home = items.find((item) => item.contentType === 'home');
	const properties = items.find((item) => item.contentType === 'siteSettings')?.properties;
	const siteName = properties?.siteName;
	if (siteName != null && typeof siteName !== 'string') {
		error(502, 'Invalid CMS response');
	}

	// Returning null evicts previously published settings, even during a background refresh.
	if (total !== 2 || !home || home.id !== home.route.startItem.id || !siteName?.trim()) {
		return { ...result, data: null };
	}

	const { path, queryString } = home.route;
	if (queryString && !queryString.startsWith('?')) {
		error(502, 'Invalid CMS response');
	}

	const homeUrl = path ? path + (queryString ?? '') : '/';
	return {
		...result,
		data: { ...properties, siteName, homeId: home.id, homeUrl }
	};
});

export function handleContentError(cause: unknown): never {
	if (cause instanceof SyntaxError) {
		error(502, 'Invalid CMS response');
	}
	if (cause instanceof TypeError || cause instanceof DOMException) {
		error(503, 'Content is temporarily unavailable');
	}
	throw cause;
}
