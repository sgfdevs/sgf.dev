import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { cachedContent } from '#lib/server/api/cached-content.ts';
import { members } from '#lib/server/api/client.ts';
import { getCollection, handleContentError } from '#lib/server/api/content.ts';
import type { IApiContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import type {
	DirectoryResponseOutput,
	DirectoryResultOutput
} from '#lib/server/api/generated/members.schemas.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { selectedSkills } from '#lib/directory-filters.ts';
import { profileHref } from './profile-links.ts';

export const getSkillFilters = cachedContent(async (client) => {
	const options = await client.members.getApiDirectoryFiltersSkills();
	if (options.status !== 200) {
		return options;
	}
	for (const { id } of options.data) {
		const skillId = Number(id);
		if (!Number.isSafeInteger(skillId) || skillId <= 0) {
			error(502, 'Invalid CMS response');
		}
	}
	return options;
});

export type MemberCardData = ReturnType<typeof memberCard>;

function memberCard(member: DirectoryResultOutput, profile: IApiContentModelOutput | undefined) {
	const { name, location, image, username, tags } = member;
	return {
		name,
		location,
		image: mediaUrl(image, CMS_URL) ?? '/images/pipey.jpg',
		href: profileHref(profile?.route, username),
		tags
	};
}

function directoryCards(data: DirectoryResponseOutput, routes: IApiContentModelOutput[]) {
	const total = Number(data.total);
	if (!Number.isSafeInteger(total) || total < 0 || data.total === '-0') {
		error(502, 'Invalid CMS response');
	}
	const profile = routes.find((item) => item.contentType === 'memberProfile');
	return {
		total,
		members: data.members.map((member) => memberCard(member, profile))
	};
}

function publishedUrl(items: IApiContentModelOutput[]) {
	if (items.length !== 1) {
		return;
	}
	const { path, queryString } = items[0].route;
	const href = path && path + (queryString ?? '');
	if (href?.startsWith('/') && validLink(href)) {
		return href;
	}
}

export type FeaturedMembersData = Awaited<ReturnType<typeof featuredMembers>>;

export async function featuredMembers(home: IApiContentModelOutput[]) {
	const result = await members.getApiDirectoryFeatured().catch(handleContentError);
	if (result.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}
	return {
		...directoryCards(result.data, home),
		directoryUrl: publishedUrl(home.filter((item) => item.contentType === 'directory'))
	};
}

export type DirectoryData = Awaited<ReturnType<typeof loadDirectory>>;

export async function loadDirectory(homeId: string, url: URL) {
	const options = await getSkillFilters().catch(handleContentError);
	if (options.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}
	const skills = selectedSkills(options.data, url);
	const [routes, results] = await Promise.all([
		getCollection({
			fetch: `descendants:${homeId}`,
			filter: ['contentType:register,memberProfile'],
			fields: 'route'
		}),
		members.getApiDirectorySearch({ skills }).catch(handleContentError)
	]);
	if (results.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}

	return {
		...directoryCards(results.data, routes),
		filters: options.data.map(({ id, name }) => ({ id, name })),
		registerUrl: publishedUrl(routes.filter((item) => item.contentType === 'register'))
	};
}
