import type { IncomingMessage } from 'node:http';
import { json } from 'node:stream/consumers';
import { isDeepStrictEqual } from 'node:util';

const content = '/umbraco/delivery/api/v2/content';
const itemPrefix = `${content}/item/`;
const startItem = { id: crypto.randomUUID(), path: 'home' };

const contentDefaults = {
	createDate: '2025-01-01T00:00:00Z',
	updateDate: '2025-01-01T00:00:00Z',
	cultures: {},
	properties: {}
};

const home = {
	...contentDefaults,
	id: startItem.id,
	contentType: 'home',
	name: 'Home',
	route: { path: '/', startItem }
};
const settings = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'siteSettings',
	route: { path: null, startItem },
	properties: {
		siteName: 'River City Coders',
		titleTemplate: '{pageTitle} | {siteName}',
		defaultMetaDescription: 'Meet the River City coding community.'
	}
};
const accountPages = [
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'login',
		name: 'Sign in',
		route: { path: '/sign-in/', startItem }
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'forgottenPassword',
		name: 'Forgotten password',
		route: { path: '/recover/', startItem }
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'resetPassword',
		name: 'Reset password',
		route: { path: '/choose/', startItem }
	}
] as const;
const pages = [
	...accountPages,
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'events',
		name: 'Events',
		route: { path: '/events/', startItem }
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'page',
		name: 'Community handbook',
		route: { path: '/handbook/', startItem },
		properties: { titleTag: null, description: null, blocks: null }
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'directory',
		name: 'Team',
		route: { path: '/team/', startItem }
	}
] as const;

const goMember = {
	name: 'Robin Reed',
	location: 'River City, MO',
	username: 'robin',
	tags: ['Go'],
	image: ''
};
const otherMember = {
	name: 'Casey Lane',
	location: 'River City, MO',
	username: 'casey',
	tags: ['Ruby'],
	image: ''
};
const requestToken = crypto.randomUUID();

export async function cmsReply(request: IncomingMessage) {
	if (request.method === 'POST' && request.url === '/api/redirects/resolve') {
		const { cookie, authorization } = request.headers;
		if (cookie !== undefined || authorization !== undefined) {
			return;
		}

		const body = await json(request);
		if (isDeepStrictEqual(body, { path: '/caf%C3%A9', query: '?ref=a%2Fb&ref=c%20d' })) {
			return Response.json({ location: 'https://example.test/meet?day=1#map', permanent: false });
		}
		if (isDeepStrictEqual(body, { path: '/caf%C3%A9', query: '' })) {
			return Response.json({ location: '/handbook/', permanent: true });
		}
		if (isDeepStrictEqual(body, { path: '/absent/', query: '' })) {
			return new Response(null, { status: 204 });
		}
		if (isDeepStrictEqual(body, { path: '/absent/', query: '?ref=offline' })) {
			return new Response(null, { status: 503 });
		}
		return;
	}

	if (request.method === 'POST' && request.url === '/api/account/forgot-password') {
		const body = await json(request).catch(() => null);
		if (
			request.headers['requestverificationtoken'] === requestToken &&
			isDeepStrictEqual(body, { email: 'reader@example.test' })
		) {
			return new Response(null, { status: 204 });
		}
		return;
	}

	if (request.method !== 'GET') {
		return;
	}

	if (
		request.url === '/api/account/session' &&
		request.headers.cookie === '.AspNetCore.Identity.Application=fictional'
	) {
		return new Response(null, { status: 503 });
	}

	if (request.url === '/api/account/antiforgery') {
		return Response.json({ requestToken });
	}

	if (request.url === '/api/directory/filters/skills') {
		return Response.json([{ id: 7, name: 'Go' }]);
	}

	const { pathname, searchParams } = new URL(request.url ?? '/', 'http://127.0.0.1');
	if (pathname === '/api/directory/search') {
		if (searchParams.size === 0) {
			return Response.json({ members: [goMember, otherMember], total: 2 });
		}
		if (searchParams.size === 1 && searchParams.get('skills') === '7') {
			return Response.json({ members: [goMember], total: 1 });
		}
	}

	if (pathname === content) {
		const scope = searchParams.get('fetch');
		const filter = searchParams.get('filter');
		if (scope === null && filter === 'contentType:siteSettings,home') {
			return Response.json({ items: [home, settings], total: 2 });
		}

		if (
			scope === `children:${home.id}` &&
			filter === 'contentType:login,register,profile,forgottenPassword,resetPassword'
		) {
			return Response.json({ items: accountPages, total: accountPages.length });
		}

		if (scope === `descendants:${home.id}` && filter === 'contentType:register,memberProfile') {
			return Response.json({ items: [], total: 0 });
		}
	}

	if (pathname.startsWith(itemPrefix) && request.headers['start-item'] === home.id) {
		const path = pathname.slice(itemPrefix.length);
		if (path === encodeURIComponent('/absent/') || path === encodeURIComponent('/caf%C3%A9/')) {
			return new Response(null, { status: 404 });
		}
		if (path === encodeURIComponent('/unavailable/')) {
			return new Response(null, { status: 503 });
		}

		const page = pages.find((item) => encodeURIComponent(item.route.path) === path);
		if (page) {
			return Response.json(page);
		}
	}
}
