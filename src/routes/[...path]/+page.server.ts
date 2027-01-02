import { error, redirect } from '@sveltejs/kit';
import { pageCache } from '#lib/server/page-cache.ts';
import { loadMemberProfile } from '#lib/server/pages/profile.ts';
import { logout, submitAccount } from './account/actions.server.ts';
import { saveProfile } from './account/profile.server.ts';
import { selectPageLoader } from './page-loader.server.ts';
import { resolvePage } from './resolve-page.server.ts';
import { resolveShortcut } from './shortcut.server.ts';
import type { Actions, PageServerLoad, PageServerLoadEvent } from './$types';

export const trailingSlash = 'ignore';

export const actions = {
	login: (event) => submitAccount(event, 'login'),
	register: (event) => submitAccount(event, 'register'),
	forgottenPassword: (event) => submitAccount(event, 'forgottenPassword'),
	resetPassword: (event) => submitAccount(event, 'resetPassword'),
	profile: saveProfile,
	logout
} satisfies Actions;

async function loadPageData(event: PageServerLoadEvent) {
	const { url } = event;
	const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
	if (path.includes('//')) {
		error(404);
	}

	const layout = await event.parent();
	const page = await resolvePage(layout.homeId, path);
	if (page === null) {
		const profile = await loadMemberProfile(layout.homeId, path);
		return profile ?? resolveShortcut(path, layout, event);
	}

	const loadPage = selectPageLoader(page, layout, event);
	if (url.pathname !== path) {
		redirect(308, path + url.search);
	}

	return loadPage();
}

export const load = (async (event) => {
	const data = await loadPageData(event);
	const cache = pageCache.getStore();
	if (cache) {
		cache.contentType = data.contentType;
	}
	return data;
}) satisfies PageServerLoad;
