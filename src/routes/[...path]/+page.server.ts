import { CMS_URL } from '$app/env/private';
import { error, redirect } from '@sveltejs/kit';
import {
	getCollection,
	getContent,
	getPageByPath,
	handleContentError
} from '#lib/server/api/content.ts';
import { imageSource } from '#lib/server/media.ts';
import { renderPageBlocks } from '#lib/server/page-blocks.ts';
import { loadCompany, loadJob } from '#lib/server/pages/details.ts';
import { devNight } from '#lib/server/pages/dev-night.ts';
import { featuredMembers, loadDirectory } from '#lib/server/pages/directory.ts';
import { groupDetails, groupListing } from '#lib/server/pages/groups.ts';
import { leadershipMembers } from '#lib/server/pages/leadership.ts';
import { jobListing } from '#lib/server/pages/jobs.ts';
import { loadMemberProfile } from '#lib/server/pages/profile.ts';
import { sponsorCards } from '#lib/server/pages/sponsors.ts';
import type { PageServerLoad } from './$types';

export const trailingSlash = 'ignore';

export const load = (async ({ url, parent }) => {
	const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
	if (path.includes('//')) error(404);

	const result = await getPageByPath(path, {
		fields:
			'properties[titleTag,description,OgImage,blocks,image,officers,boardOfDirectors,history,aboutText,groupImage,leaders,location,establishedText,' +
			'websiteUrl,twitterUrl,linkedInUrl,facebookUrl,instagramUrl,youTubeUrl,skillTags[properties[displayName]],' +
			'headline,featuredImage,featuredEmbed,isFoundingSponsor,employmentType,compensation,jobDescription,applyURL]',
		expand: 'properties[skillTags]'
	}).catch(handleContentError);

	if (result.status === 404) return loadMemberProfile(path);
	if ([401, 403].includes(result.status)) error(404);
	if (result.status !== 200) error(503, 'Content is temporarily unavailable');

	const page = result.data;
	if (!page?.route?.path || !page.name) error(502, 'Invalid CMS response');
	if (page.route.path !== path) error(404);

	let meta;
	switch (page.contentType) {
		case 'page':
		case 'about':
		case 'directory':
		case 'memberProfile':
			meta = page.properties;
			break;
		case 'home':
		case 'leadership':
		case 'groups':
		case 'group':
		case 'company':
		case 'jobs':
		case 'job':
			break;
		default:
			error(404);
	}

	if (url.pathname !== path) redirect(308, path + url.search);

	let leadership;
	if (page.contentType === 'leadership') {
		let profileRoot;
		if (page.properties?.officers?.length || page.properties?.boardOfDirectors?.length) {
			const profiles = await getContent({
				fetch: `descendants:${page.route.startItem.id}`,
				filter: ['contentType:memberProfile'],
				fields: 'route',
				take: 1
			}).catch(handleContentError);
			if (profiles.status !== 200) error(503, 'Content is temporarily unavailable');
			if (profiles.data.total === 1) profileRoot = profiles.data.items[0]?.route.path;
		}
		leadership = leadershipMembers(page.properties, profileRoot, CMS_URL);
	}

	const home =
		page.contentType === 'home'
			? await getCollection({
					fetch: `descendants:${page.id}`,
					filter: ['contentType:event,memberProfile,companies,company,directory'],
					fields: 'properties[date,image,isSponsor,isFoundingSponsor,websiteUrl]'
				})
			: null;
	const hostGroupId =
		home || page.contentType === 'groups' ? (await parent()).hostGroupId : undefined;
	const [event, featured] = home
		? await Promise.all([devNight(home, hostGroupId), featuredMembers(home)])
		: [null, null];
	const job = page.contentType === 'job' ? await loadJob(page) : null;
	return {
		contentType: page.contentType,
		leadership,
		directory:
			page.contentType === 'directory' ? await loadDirectory(page.route.startItem.id, url) : null,
		name: job?.company ? `${page.name} at ${job.company}` : page.name,
		titleTag: meta?.titleTag,
		description: meta?.description,
		socialImage: imageSource(meta?.OgImage?.[0], CMS_URL)?.src,
		devNight: event,
		featured,
		sponsors: home ? sponsorCards(home, CMS_URL) : null,
		groups: page.contentType === 'groups' ? await groupListing(page.id, hostGroupId) : null,
		group: page.contentType === 'group' ? await groupDetails(page) : null,
		company: page.contentType === 'company' ? await loadCompany(page) : null,
		job,
		jobs:
			page.contentType === 'jobs'
				? jobListing(
						await getCollection({
							fetch: `descendants:${page.route.startItem.id}`,
							filter: ['contentType:companies,company,job'],
							fields: 'properties[location,employmentType,compensation]'
						})
					)
				: null,
		blocks:
			page.contentType === 'page' ||
			page.contentType === 'about' ||
			page.contentType === 'memberProfile'
				? renderPageBlocks(page.properties?.blocks, CMS_URL)
				: []
	};
}) satisfies PageServerLoad;
