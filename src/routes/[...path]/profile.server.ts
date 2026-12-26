import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { members } from '#lib/server/api/client.ts';
import { getCollection, getPageByPath, handleContentError } from '#lib/server/api/content.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { sanitizeContent } from '#lib/server/page-blocks.ts';
import { profileRoute, profileWebsite } from './profile.ts';
import { skillHref } from './skills.ts';

export async function loadMemberProfile(path: string) {
	const route = profileRoute(path);
	if (!route) error(404);

	const parent = await getPageByPath(route.parent, { fields: 'route' }).catch(handleContentError);
	if ([401, 403, 404].includes(parent.status)) error(404);
	if (parent.status !== 200) error(503, 'Content is temporarily unavailable');
	const root = parent.data;
	if (!root?.route?.path) error(502, 'Invalid CMS response');
	if (root.contentType !== 'memberProfile' || root.route.path !== route.parent) error(404);

	const result = await members
		.getApiMembersByUsername({ username: route.username })
		.catch(handleContentError);
	if ([401, 403, 404].includes(result.status)) error(404);
	if (result.status !== 200) error(503, 'Content is temporarily unavailable');
	const member = result.data;
	if (!member?.displayName || !Array.isArray(member.tags) || !Array.isArray(member.skills))
		error(502, 'Invalid CMS response');

	const directories = member.skills.length
		? await getCollection({
				fetch: `descendants:${root.route.startItem.id}`,
				filter: ['contentType:directory'],
				fields: 'route'
			})
		: [];
	const directory = directories.length === 1 ? directories[0].route : undefined;
	const website = profileWebsite(member.websiteUrl);
	const socials = [
		{ href: member.twitterUrl, label: 'Twitter', icon: '\uf099' },
		{ href: member.linkedInUrl, label: 'LinkedIn', icon: '\uf08c' },
		{ href: member.facebookUrl, label: 'Facebook', icon: '\uf09a' },
		{ href: member.instagramUrl, label: 'Instagram', icon: '\uf16d' },
		{ href: member.youTubeUrl, label: 'Youtube', icon: '\uf167' }
	].filter(({ href }) => href && validLink(href));

	return {
		contentType: root.contentType,
		blocks: [],
		name: member.displayName,
		profile: {
			name: member.name,
			jobTitle: member.jobTitle,
			image: mediaUrl(member.image, CMS_URL) ?? '/images/pipey.jpg',
			tags: member.tags,
			location: member.location,
			memberSince: member.memberSince,
			availableForWork: member.availableForWork,
			website,
			socials,
			biography: sanitizeContent(member.aboutText ?? '', CMS_URL),
			skills: member.skills.map(({ label, segment }) => ({
				label,
				href: skillHref(segment, directory)
			}))
		}
	};
}
