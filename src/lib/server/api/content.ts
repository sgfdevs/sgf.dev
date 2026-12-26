import { error } from '@sveltejs/kit';
import { validLink } from '../navigation.ts';
import { cachedContent, type ContentClient } from './cached-content.ts';
import type {
	GetContentItemByPathParams,
	GetContentParams,
	IApiContentResponseModel,
	PublicMember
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

function canCache(item: IApiContentResponseModel) {
	return (
		item.contentType !== 'leadership' &&
		item.contentType !== 'group' &&
		item.contentType !== 'presentation'
	);
}

function validMember(member: PublicMember) {
	return (
		typeof member?.name === 'string' &&
		Array.isArray(member.tags) &&
		member.tags.every((tag) => typeof tag === 'string') &&
		[
			member.username,
			member.imageUrl,
			member.firstName,
			member.lastName,
			member.city,
			member.state,
			member.officerTitle,
			member.officerBio
		].every((value) => value == null || typeof value === 'string')
	);
}

function validPickers(item: IApiContentResponseModel) {
	if (item.contentType === 'presentation') {
		const blocks = item.properties?.presenters;
		return (
			blocks == null ||
			(Array.isArray(blocks.items) &&
				blocks.items.every((block) => {
					const content = block?.content;
					if (!content?.contentType) return false;
					if (content.contentType !== 'presenterPicker') return true;
					const member = content.properties?.member;
					return member == null || validMember(member);
				}))
		);
	}
	if (item.contentType === 'group' || item.contentType === 'leadership') {
		const picks =
			item.contentType === 'group'
				? [item.properties?.leaders]
				: [item.properties?.officers, item.properties?.boardOfDirectors, item.properties?.history];
		return picks.every((list) => list == null || (Array.isArray(list) && list.every(validMember)));
	}
	return true;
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
		validPickers(item) &&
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
	async ({ delivery }, path: string, params?: GetContentItemByPathParams) => {
		const result = await delivery.getContentItemByPath({ path }, params, {
			headers: { 'Start-Item': 'home' }
		});
		if (result.status !== 200) return result;
		const page = result.data;
		if (!validContent(page) || !page.route.path || !hasText(page.name))
			error(502, 'Invalid CMS response');
		return { ...result, cacheable: canCache(page), data: { ...page, name: page.name } };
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
	return { ...result, cacheable: page.items.every(canCache) };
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
	const settings = items.filter((item) => item.contentType === 'siteSettings');
	const properties = settings[0]?.properties;
	const siteName = properties?.siteName;
	if (siteName != null && typeof siteName !== 'string') error(502, 'Invalid CMS response');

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
