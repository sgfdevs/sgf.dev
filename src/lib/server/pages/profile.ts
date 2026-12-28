import { error } from '@sveltejs/kit';
import { members } from '#lib/server/api/client.ts';
import {
	getCollection,
	getContent,
	getPageByPath,
	handleContentError
} from '#lib/server/api/content.ts';
import { sanitizeContent } from '#lib/server/content-html.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { profileRoute, profileWebsite } from './profile-links.ts';
import { skillHref } from './skills.ts';

export type MemberProfileData = NonNullable<
	Awaited<ReturnType<typeof loadMemberProfile>>
>['profile'];

export async function loadProfileRoot(homeId: string) {
	const profiles = await getContent({
		fetch: `descendants:${homeId}`,
		filter: ['contentType:memberProfile'],
		sort: ['sortOrder:asc'],
		fields: 'route',
		take: 1
	}).catch(handleContentError);
	if (profiles.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}
	return profiles.data.items[0]?.route;
}

export async function loadMemberProfile(homeId: string, path: string) {
	const route = profileRoute(path);
	if (!route) {
		return null;
	}

	let parentPath = route.parent;
	let parent = await getPageByPath(homeId, parentPath, { fields: 'route' }).catch(
		handleContentError
	);
	if (parent.status === 404 && parentPath !== parentPath.toLowerCase()) {
		parentPath = parentPath.toLowerCase();
		parent = await getPageByPath(homeId, parentPath, { fields: 'route' }).catch(handleContentError);
	}
	if (parent.status === 404) {
		return null;
	}
	if ([401, 403].includes(parent.status)) {
		error(404);
	}
	if (parent.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}
	const root = parent.data;
	if (root.route.path?.replace(/\/?$/, '/') !== parentPath) {
		error(404);
	}
	if (root.contentType !== 'memberProfile') {
		return null;
	}

	const candidate = parentPath + route.username + '/';
	if (candidate !== path) {
		const page = await getPageByPath(homeId, candidate, { fields: 'route' }).catch(
			handleContentError
		);
		if ([200, 401, 403].includes(page.status)) {
			error(404);
		}
		if (page.status !== 404) {
			error(503, 'Content is temporarily unavailable');
		}
	}

	const result = await members
		.getApiMembersByUsername({ username: route.username })
		.catch(handleContentError);
	if ([401, 403, 404].includes(result.status)) {
		error(404);
	}
	if (result.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}
	const member = result.data;

	const directories = member.skills.length
		? await getCollection({
				fetch: `descendants:${homeId}`,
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
			image: mediaUrl(member.image) ?? '/images/pipey.jpg',
			tags: member.tags,
			location: member.location,
			memberSince: member.memberSince,
			availableForWork: member.availableForWork,
			website,
			socials,
			biography: sanitizeContent(member.aboutText ?? ''),
			skills: member.skills.map(({ label, segment }) => ({
				label,
				href: skillHref(segment, directory)
			}))
		}
	};
}
