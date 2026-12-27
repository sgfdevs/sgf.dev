import { CMS_URL } from '$app/env/private';
import { error, redirect } from '@sveltejs/kit';
import { members } from '#lib/server/api/client.ts';
import { handleContentError } from '#lib/server/api/content.ts';
import { RedirectResponse } from '#lib/server/api/generated/members.schemas.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import type { LayoutServerData } from '../$types';
import { isAccountPage } from './account/account.server.ts';
import type { PageServerLoadEvent } from './$types';

function hasPrivateQuery(url: URL) {
	for (const key of url.searchParams.keys()) {
		const name = key.replace(/[^a-z0-9]/gi, '').toLowerCase();
		if (
			/(token|signature|credentials?|password|secret|accesskey|apikey)$/.test(name) ||
			/^(auth|authorization|authcode|code|key|sig|passwd|pwd)$/.test(name) ||
			/^(session|sessionid|sid|nonce|csrf)$/.test(name) ||
			/^(member|memberid|user|userid|username|email|phone)$/.test(name) ||
			/^(name|firstname|lastname|fullname)$/.test(name)
		) {
			return true;
		}
	}
	return false;
}

function validShortcutPath(path: string) {
	if (/%2f/i.test(path)) {
		return false;
	}

	try {
		const decoded = decodeURIComponent(path);
		return !/^\/umbraco(?:\/|$)/i.test(decoded) && !/[\\?#\p{Cc}]/u.test(decoded);
	} catch {
		return false;
	}
}

export async function resolveShortcut(
	path: string,
	{ accountLinks }: LayoutServerData,
	{ request, url, setHeaders }: PageServerLoadEvent
): Promise<never> {
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		error(404);
	}

	setHeaders({ 'cache-control': 'private, no-store' });
	if (
		isAccountPage(accountLinks, 'resetPassword', path) ||
		!validShortcutPath(url.pathname) ||
		hasPrivateQuery(url)
	) {
		error(404);
	}

	const result = await members
		.postApiRedirectsResolve(
			{ path: url.pathname, query: url.search },
			{ cache: 'no-store', credentials: 'omit' }
		)
		.catch(handleContentError);
	if (result.status === 204) {
		error(404);
	}
	if (result.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}

	// Orval skips response validation when this endpoint declares both 200 and 204.
	const parsed = RedirectResponse.safeParse(result.data);
	if (!parsed.success) {
		error(502, 'Invalid CMS response');
	}

	const { location, permanent } = parsed.data;
	if (location !== location.trim() || !validLink(location)) {
		error(502, 'Invalid CMS response');
	}
	const href = mediaUrl(location, CMS_URL) ?? location;
	const local = href.startsWith('/');
	const target = URL.parse(href, local ? url.origin : undefined);
	if (
		!target ||
		(target.protocol !== 'https:' && target.protocol !== 'http:') ||
		target.username ||
		target.password ||
		(local && target.pathname.startsWith('//'))
	) {
		error(502, 'Invalid CMS response');
	}
	if (
		target.origin === url.origin &&
		target.pathname === url.pathname &&
		target.search === url.search
	) {
		error(502, 'Invalid CMS response');
	}

	const destination = local ? target.href.slice(target.origin.length) : target.href;
	redirect(permanent ? 301 : 307, destination, { external: !local });
}
