import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { cachedContent } from '#lib/server/api/cached-content.ts';
import { members } from '#lib/server/api/client.ts';
import { getCollection, handleContentError } from '#lib/server/api/content.ts';
import type { IApiContentModel } from '#lib/server/api/generated/delivery.ts';
import type { DirectoryResult } from '#lib/server/api/generated/members.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { selectedSkills } from '#lib/directory-filters.ts';
import { profileHref } from './profile-links.ts';

export const getSkillFilters = cachedContent(async (client) => {
	const options = await client.members.getApiDirectoryFiltersSkills();
	if (options.status !== 200) return options;
	if (
		!Array.isArray(options.data) ||
		options.data.some(
			(option) =>
				typeof option?.name !== 'string' ||
				!isNonNegativeInteger(option.id) ||
				Number(option.id) === 0
		)
	)
		error(502, 'Invalid CMS response');
	return options;
});

function isNonNegativeInteger(value: number | string) {
	if (typeof value === 'string' && /^(0|[1-9]\d*)$/.test(value)) value = Number(value);
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export type MemberCardData = ReturnType<typeof memberCard>;

function memberCard(member: DirectoryResult, profile: IApiContentModel | undefined) {
	if (!member) error(502, 'Invalid CMS response');
	const { name, location, image, username, tags } = member;
	if (
		typeof name !== 'string' ||
		typeof location !== 'string' ||
		typeof image !== 'string' ||
		typeof username !== 'string' ||
		!Array.isArray(tags) ||
		tags.some((tag) => typeof tag !== 'string')
	)
		error(502, 'Invalid CMS response');

	return {
		name,
		location,
		image: mediaUrl(image, CMS_URL) ?? '/images/pipey.jpg',
		href: profileHref(profile?.route, username),
		tags
	};
}

async function getFeatured() {
	const result = await members.getApiDirectoryFeatured().catch(handleContentError);
	if (result.status !== 200) error(503, 'Content is temporarily unavailable');
	if (!Array.isArray(result.data?.members) || !isNonNegativeInteger(result.data.total))
		error(502, 'Invalid CMS response');
	return result.data;
}

function publishedUrl(items: IApiContentModel[]) {
	if (items.length !== 1) return;
	const { path, queryString } = items[0].route;
	const href = path && path + (queryString ?? '');
	if (href?.startsWith('/') && validLink(href)) return href;
}

export type FeaturedMembersData = Awaited<ReturnType<typeof featuredMembers>>;

export async function featuredMembers(home: IApiContentModel[]) {
	const { total, members } = await getFeatured();
	const profile = home.find((item) => item.contentType === 'memberProfile');
	return {
		total,
		members: members.map((member) => memberCard(member, profile)),
		directoryUrl: publishedUrl(home.filter((item) => item.contentType === 'directory'))
	};
}

export type DirectoryData = Awaited<ReturnType<typeof loadDirectory>>;

export async function loadDirectory(homeId: string, url: URL) {
	const options = await getSkillFilters().catch(handleContentError);
	if (options.status !== 200) error(503, 'Content is temporarily unavailable');
	const skills = selectedSkills(options.data, url);
	const [routes, results, featured] = await Promise.all([
		getCollection({
			fetch: `descendants:${homeId}`,
			filter: ['contentType:register,memberProfile'],
			fields: 'route'
		}),
		members.getApiDirectorySearch({ skills }).catch(handleContentError),
		skills.length ? getFeatured() : null
	]);
	if (results.status !== 200) error(503, 'Content is temporarily unavailable');
	if (!Array.isArray(results.data?.members)) error(502, 'Invalid CMS response');
	const profile = routes.find((item) => item.contentType === 'memberProfile');

	return {
		total: featured?.total ?? results.data.members.length,
		filters: options.data.map(({ id, name }) => ({ id, name })),
		members: results.data.members.map((member) => memberCard(member, profile)),
		registerUrl: publishedUrl(routes.filter((item) => item.contentType === 'register'))
	};
}
