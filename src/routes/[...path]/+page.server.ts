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
import { loadCompany, loadJob, loadJobs } from '#lib/server/pages/details.ts';
import { devNight } from '#lib/server/pages/dev-night.ts';
import { featuredMembers, loadDirectory } from '#lib/server/pages/directory.ts';
import { groupDetails, groupListing } from '#lib/server/pages/groups.ts';
import { leadershipMembers } from '#lib/server/pages/leadership.ts';
import { loadMemberProfile } from '#lib/server/pages/profile.ts';
import { sponsorCards } from '#lib/server/pages/sponsors.ts';
import { codeOfConductLink, destination, isAccountPage } from './account/account.server.ts';
import { logout, submitAccount } from './account/actions.server.ts';
import { saveProfile } from './account/profile.server.ts';
import type { AccountKind } from './account/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const trailingSlash = 'ignore';

export const actions = {
	login: (event) => submitAccount(event, 'login'),
	register: (event) => submitAccount(event, 'register'),
	forgottenPassword: (event) => submitAccount(event, 'forgottenPassword'),
	resetPassword: (event) => submitAccount(event, 'resetPassword'),
	profile: saveProfile,
	logout
} satisfies Actions;

export const load = (async ({ url, parent, request, setHeaders }) => {
	const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
	if (path.includes('//')) {
		error(404);
	}

	const { homeId, hostGroupId, accountLinks, homeUrl } = await parent();
	const result = await getPageByPath(homeId, path, {
		fields:
			'properties[titleTag,description,OgImage,blocks,image,officers,boardOfDirectors,history,aboutText,groupImage,leaders,location,establishedText,' +
			'websiteUrl,twitterUrl,linkedInUrl,facebookUrl,instagramUrl,youTubeUrl,skillTags[properties[displayName]],' +
			'headline,featuredImage,featuredEmbed,isFoundingSponsor,employmentType,compensation,jobDescription,applyURL,codeOfConductPage]',
		expand: 'properties[skillTags]'
	}).catch(handleContentError);

	if (result.status === 404) {
		return loadMemberProfile(homeId, path);
	}
	if ([401, 403].includes(result.status)) {
		error(404);
	}
	if (result.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}

	const page = result.data;
	if (page.route.path !== path) {
		error(404);
	}

	let meta;
	let accountKind: AccountKind | undefined;
	switch (page.contentType) {
		case 'login':
		case 'register':
		case 'forgottenPassword':
		case 'resetPassword':
			accountKind = page.contentType;
			break;
		case 'page':
		case 'about':
		case 'directory':
		case 'memberProfile':
			meta = page.properties;
			break;
		case 'profile':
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

	if (page.contentType === 'resetPassword' && request.method !== 'POST') {
		setHeaders({ 'cache-control': 'private, no-store' });
	}

	if (url.pathname !== path) {
		redirect(308, path + url.search);
	}

	let account;
	if (accountKind) {
		const route =
			page.contentType === 'register' ? page.properties?.codeOfConductPage?.route : undefined;
		const published = isAccountPage(accountLinks, accountKind, path);
		const target = destination(accountKind, accountLinks, homeUrl);
		const invalidLink =
			accountKind === 'resetPassword' &&
			(!url.searchParams.get('memberId')?.trim() || !url.searchParams.get('token')?.trim());

		account = {
			kind: accountKind,
			codeOfConduct: codeOfConductLink(route),
			disabled: !published || !target,
			invalidLink
		};
	}

	let leadership;
	if (page.contentType === 'leadership') {
		let profileRoot;
		if (page.properties?.officers?.length || page.properties?.boardOfDirectors?.length) {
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
			profileRoot = profiles.data.items[0]?.route;
		}
		leadership = leadershipMembers(page.properties, profileRoot, CMS_URL);
	}

	let event = null;
	let featured = null;
	let sponsors = null;
	if (page.contentType === 'home') {
		const homeItems = await getCollection({
			fetch: `descendants:${homeId}`,
			filter: ['contentType:event,memberProfile,companies,company,directory'],
			fields: 'properties[date,image,isSponsor,isFoundingSponsor,websiteUrl]'
		});
		[event, featured] = await Promise.all([
			devNight(homeItems, hostGroupId),
			featuredMembers(homeItems)
		]);
		sponsors = sponsorCards(homeItems, CMS_URL);
	}

	const job = page.contentType === 'job' ? await loadJob(page) : null;
	return {
		contentType: page.contentType,
		account,
		profileEditor: page.contentType === 'profile' && isAccountPage(accountLinks, 'profile', path),
		leadership,
		directory: page.contentType === 'directory' ? await loadDirectory(homeId, url) : null,
		name: job?.company ? `${page.name} at ${job.company}` : page.name,
		titleTag: meta?.titleTag,
		description: meta?.description,
		socialImage: imageSource(meta?.OgImage?.[0], CMS_URL)?.src,
		devNight: event,
		featured,
		sponsors,
		groups: page.contentType === 'groups' ? await groupListing(page.id, hostGroupId) : null,
		group: page.contentType === 'group' ? await groupDetails(page) : null,
		company: page.contentType === 'company' ? await loadCompany(page) : null,
		job,
		jobs: page.contentType === 'jobs' ? await loadJobs(homeId) : null,
		blocks:
			page.contentType === 'page' ||
			page.contentType === 'about' ||
			page.contentType === 'memberProfile'
				? renderPageBlocks(page.properties?.blocks, CMS_URL)
				: []
	};
}) satisfies PageServerLoad;
