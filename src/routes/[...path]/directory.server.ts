import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { cachedContent } from '#lib/server/api/cached-content.ts';
import { members } from '#lib/server/api/client.ts';
import { getCollection, handleContentError } from '#lib/server/api/content.ts';
import type { DirectoryResult } from '#lib/server/api/generated/members.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { selectedSkills } from './directory-filters.ts';

const getSkills = cachedContent(() => members.getApiDirectoryFiltersSkills());

function memberCard({ name, location, image, url, tags }: DirectoryResult) {
	return {
		name,
		location,
		image: mediaUrl(image, CMS_URL) ?? '/images/pipey.jpg',
		href: url?.startsWith('/') && validLink(url) ? url : undefined,
		tags
	};
}

async function getFeatured() {
	const result = await members.getApiDirectoryFeatured().catch(handleContentError);
	if (result.status !== 200) error(503, 'Content is temporarily unavailable');
	if (!Array.isArray(result.data?.members) || !/^\d+$/.test(String(result.data.total)))
		error(502, 'Invalid CMS response');
	return result.data;
}

export async function loadDirectory(homeId: string, url: URL) {
	const options = await getSkills().catch(handleContentError);
	if (options.status !== 200) error(503, 'Content is temporarily unavailable');
	if (!Array.isArray(options.data)) error(502, 'Invalid CMS response');

	const skills = selectedSkills(options.data, url);
	const [registrations, results, featured] = await Promise.all([
		getCollection({
			fetch: `descendants:${homeId}`,
			filter: ['contentType:register'],
			fields: 'route'
		}),
		members.getApiDirectorySearch({ skills }).catch(handleContentError),
		skills.length ? getFeatured() : null
	]);
	if (results.status !== 200) error(503, 'Content is temporarily unavailable');
	if (!Array.isArray(results.data)) error(502, 'Invalid CMS response');

	const register = registrations.length === 1 ? registrations[0].route : undefined;
	const href = register?.path && register.path + (register.queryString ?? '');
	return {
		total: featured?.total ?? results.data.length,
		filters: options.data.map(({ id, name }) => ({ id, name })),
		members: results.data.map(memberCard),
		registerUrl: href?.startsWith('/') && validLink(href) ? href : undefined
	};
}
