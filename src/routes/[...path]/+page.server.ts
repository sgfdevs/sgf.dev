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

	const { contentType, name, properties } = page;
	switch (contentType) {
		case 'resetPassword':
			if (request.method !== 'POST') {
				setHeaders({ 'cache-control': 'private, no-store' });
			}
			break;
		case 'page':
		case 'about':
		case 'directory':
		case 'memberProfile':
		case 'login':
		case 'register':
		case 'forgottenPassword':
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

	if (url.pathname !== path) {
		redirect(308, path + url.search);
	}

	switch (contentType) {
		case 'home': {
			const homeItems = await getCollection({
				fetch: `descendants:${homeId}`,
				filter: ['contentType:event,memberProfile,companies,company,directory'],
				fields: 'properties[date,image,isSponsor,isFoundingSponsor,websiteUrl]'
			});
			const [event, featured] = await Promise.all([
				devNight(homeItems, hostGroupId),
				featuredMembers(homeItems)
			]);
			return {
				contentType,
				name,
				devNight: event,
				featured,
				sponsors: sponsorCards(homeItems, CMS_URL)
			};
		}
		case 'login':
		case 'register':
		case 'forgottenPassword':
		case 'resetPassword': {
			const route = contentType === 'register' ? properties?.codeOfConductPage?.route : undefined;
			const published = isAccountPage(accountLinks, contentType, path);
			const target = destination(contentType, accountLinks, homeUrl);
			const invalidLink =
				contentType === 'resetPassword' &&
				(!url.searchParams.get('memberId')?.trim() || !url.searchParams.get('token')?.trim());

			return {
				contentType,
				name,
				account: {
					kind: contentType,
					codeOfConduct: codeOfConductLink(route),
					disabled: !published || !target,
					invalidLink
				}
			};
		}
		case 'profile':
			return { contentType, name, profileEditor: isAccountPage(accountLinks, 'profile', path) };
		case 'groups':
			return { contentType, name, groups: await groupListing(page.id, hostGroupId) };
		case 'group':
			return { contentType, name, group: await groupDetails(page) };
		case 'company':
			return { contentType, name, company: await loadCompany(page) };
		case 'job': {
			const job = await loadJob(page);
			return { contentType, name: job.company ? `${name} at ${job.company}` : name, job };
		}
		case 'jobs':
			return { contentType, name, jobs: await loadJobs(homeId) };
		case 'leadership': {
			let profileRoot;
			if (properties?.officers?.length || properties?.boardOfDirectors?.length) {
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
			return {
				contentType,
				name,
				leadership: leadershipMembers(properties, profileRoot, CMS_URL)
			};
		}
		case 'page':
		case 'about':
		case 'memberProfile':
		case 'directory': {
			const metadata = {
				name,
				titleTag: properties?.titleTag,
				description: properties?.description,
				socialImage: imageSource(properties?.OgImage?.[0], CMS_URL)?.src
			};
			if (contentType === 'directory') {
				return { contentType, ...metadata, directory: await loadDirectory(homeId, url) };
			}
			return {
				contentType,
				...metadata,
				blocks: renderPageBlocks(properties?.blocks, CMS_URL)
			};
		}
	}
}) satisfies PageServerLoad;
