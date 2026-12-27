import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { imageSource } from '#lib/server/media.ts';
import { renderPageBlocks } from '#lib/server/page-blocks.ts';
import { loadCompany, loadJob, loadJobs } from '#lib/server/pages/details.ts';
import { loadDirectory } from '#lib/server/pages/directory.ts';
import { groupDetails, groupListing } from '#lib/server/pages/groups.ts';
import type { LayoutServerData } from '../$types';
import { loadAccountPage } from './account/load-page.server.ts';
import { loadHome } from './home.server.ts';
import { loadLeadership } from './leadership.server.ts';
import type { ResolvedPage } from './resolve-page.server.ts';
import type { PageServerLoadEvent } from './$types';

export function selectPageLoader(
	page: ResolvedPage,
	layout: LayoutServerData,
	{ url, request, setHeaders }: PageServerLoadEvent
) {
	const { homeId, hostGroupId } = layout;
	const { contentType, name, properties } = page;

	switch (contentType) {
		case 'home':
			return async () => ({ contentType, name, ...(await loadHome(homeId, hostGroupId)) });
		case 'login':
		case 'register':
		case 'forgottenPassword':
		case 'profile':
		case 'resetPassword':
			if (contentType === 'resetPassword' && request.method !== 'POST') {
				setHeaders({ 'cache-control': 'private, no-store' });
			}
			return () => loadAccountPage(page, layout, url);
		case 'groups':
			return async () => ({ contentType, name, groups: await groupListing(page.id, hostGroupId) });
		case 'group':
			return async () => ({ contentType, name, group: await groupDetails(page) });
		case 'company':
			return async () => ({ contentType, name, company: await loadCompany(page) });
		case 'job':
			return async () => {
				const job = await loadJob(page);
				return { contentType, name: job.company ? `${name} at ${job.company}` : name, job };
			};
		case 'jobs':
			return async () => ({ contentType, name, jobs: await loadJobs(homeId) });
		case 'leadership':
			return async () => ({
				contentType,
				name,
				leadership: await loadLeadership(properties, homeId)
			});
		case 'page':
		case 'about':
		case 'memberProfile':
		case 'directory':
			return async () => {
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
			};
		default:
			error(404);
	}
}
