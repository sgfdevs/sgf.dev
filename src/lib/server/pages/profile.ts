import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { members } from '#lib/server/api/client.ts';
import { getCollection, getPageByPath, handleContentError } from '#lib/server/api/content.ts';
import type { MemberProfileResult } from '#lib/server/api/generated/members.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { sanitizeContent } from '#lib/server/page-blocks.ts';
import { profileRoute, profileWebsite } from './profile-links.ts';
import { skillHref } from './skills.ts';

export type MemberProfileData = Awaited<ReturnType<typeof loadMemberProfile>>['profile'];

function validProfile(member: MemberProfileResult) {
	if (
		typeof member?.name !== 'string' ||
		typeof member.displayName !== 'string' ||
		typeof member.location !== 'string' ||
		typeof member.image !== 'string' ||
		typeof member.availableForWork !== 'boolean'
	) {
		return false;
	}

	const nullableText = [
		member.jobTitle,
		member.memberSince,
		member.websiteUrl,
		member.twitterUrl,
		member.linkedInUrl,
		member.facebookUrl,
		member.instagramUrl,
		member.youTubeUrl,
		member.aboutText
	];
	return (
		nullableText.every((value) => value === null || typeof value === 'string') &&
		Array.isArray(member.tags) &&
		member.tags.every((tag) => typeof tag === 'string') &&
		Array.isArray(member.skills) &&
		member.skills.every(
			(skill) =>
				typeof skill?.label === 'string' &&
				(skill.segment === null || typeof skill.segment === 'string')
		)
	);
}

export async function loadMemberProfile(homeId: string, path: string) {
	const route = profileRoute(path);
	if (!route) {
		error(404);
	}

	let parentPath = route.parent;
	let parent = await getPageByPath(homeId, parentPath, { fields: 'route' }).catch(
		handleContentError
	);
	if (parent.status === 404 && parentPath !== parentPath.toLowerCase()) {
		parentPath = parentPath.toLowerCase();
		parent = await getPageByPath(homeId, parentPath, { fields: 'route' }).catch(handleContentError);
	}
	if ([401, 403, 404].includes(parent.status)) {
		error(404);
	}
	if (parent.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}
	const root = parent.data;
	if (
		root.contentType !== 'memberProfile' ||
		root.route.path?.replace(/\/?$/, '/') !== parentPath
	) {
		error(404);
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
	if (!validProfile(member)) {
		error(502, 'Invalid CMS response');
	}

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
