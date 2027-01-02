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
	route: { path: '/', queryString: '?lang=en', startItem }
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
		contentType: 'profile',
		name: 'Edit profile',
		route: { path: '/edit-profile/', startItem }
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'login',
		name: 'Sign in',
		route: { path: '/sign-in/', queryString: '?lang=en', startItem }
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
const groups = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'groups',
	name: 'Clubs',
	route: { path: '/clubs/', startItem }
};
const leader = {
	name: 'Robin Reed',
	firstName: 'Robin',
	lastName: 'Reed',
	username: 'Robin7',
	imageUrl: null,
	city: 'River City',
	state: 'MO',
	jobTitle: null,
	officerTitle: null,
	officerBio: null,
	tags: ['Volunteer']
};
const group = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'group',
	name: 'Go Club',
	route: { path: '/clubs/go/', startItem },
	properties: {
		leaders: [
			leader,
			{ ...leader, name: 'Sam Bell', firstName: 'Sam', lastName: 'Bell', username: null }
		]
	}
};
const memberProfile = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'memberProfile',
	name: 'People',
	route: { path: '/community/people/', queryString: '?lang=en', startItem }
};
const pages = [
	home,
	...accountPages,
	groups,
	group,
	memberProfile,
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
const caseyToken = crypto.randomUUID();

export async function cmsReply(request: IncomingMessage) {
	if (request.method === 'POST' && request.url === '/api/redirects/resolve') {
		const { cookie, authorization } = request.headers;
		if (cookie !== undefined || authorization !== undefined) {
			return;
		}

		const body = await json(request);
		if (isDeepStrictEqual(body, { path: '/cms/caf%C3%A9', query: '?ref=a%2Fb&ref=c%20d' })) {
			return Response.json({ location: 'https://example.test/meet?day=1#map', permanent: false });
		}
		if (isDeepStrictEqual(body, { path: '/cms/caf%C3%A9', query: '' })) {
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

	if (request.method === 'POST' && request.url === '/api/account/login') {
		const body = await json(request);
		if (
			request.headers['requestverificationtoken'] === requestToken &&
			isDeepStrictEqual(body, { username: otherMember.username, password: 'fictional' })
		) {
			return new Response(null, {
				status: 204,
				headers: { 'set-cookie': '.AspNetCore.Identity.Application=casey; Path=/; HttpOnly' }
			});
		}
		return;
	}

	const casey = request.headers.cookie === '.AspNetCore.Identity.Application=casey';
	const robin = request.headers.cookie === '.AspNetCore.Identity.Application=editor';
	const memberToken = casey ? caseyToken : requestToken;
	if (request.method === 'POST' && request.url === '/api/account/logout') {
		if ((casey || robin) && request.headers['requestverificationtoken'] === memberToken) {
			return new Response(null, { status: 204 });
		}
		return new Response(null, { status: 400 });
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

	if (casey || robin) {
		if (request.url === '/api/account/session') {
			return Response.json({
				name: casey ? otherMember.name : leader.name,
				requestToken: memberToken
			});
		}
		if (request.url === '/api/account/profile') {
			return Response.json({
				email: casey ? 'casey@example.test' : 'robin@example.test',
				skillOptions: [],
				skills: [],
				groupOptions: [],
				groups: []
			});
		}
	}

	if (request.url === '/api/account/antiforgery') {
		return Response.json({ requestToken });
	}

	if (request.url === '/api/members/Robin7') {
		return Response.json({
			name: leader.name,
			displayName: leader.name,
			jobTitle: null,
			location: 'River City, MO',
			image: '',
			tags: leader.tags,
			memberSince: null,
			availableForWork: false,
			websiteUrl: null,
			twitterUrl: null,
			linkedInUrl: null,
			facebookUrl: null,
			instagramUrl: null,
			youTubeUrl: null,
			aboutText: '<a href="local/?day=today#agenda"><img src="/media/badge.svg" alt=""></a>',
			skills: []
		});
	}

	if (request.url === '/api/directory/featured') {
		return Response.json({ members: [], total: 0 });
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

		if (scope === `children:${groups.id}` && filter === 'contentType:group') {
			return Response.json({ items: [group], total: 1 });
		}

		if (
			scope === `descendants:${home.id}` &&
			(filter === 'contentType:memberProfile' ||
				filter === 'contentType:event,directory,memberProfile' ||
				filter === 'contentType:event,memberProfile,companies,company,directory')
		) {
			return Response.json({ items: [memberProfile], total: 1 });
		}

		if (scope === `descendants:${home.id}` && filter === 'contentType:register,memberProfile') {
			return Response.json({ items: [], total: 0 });
		}
	}

	if (pathname.startsWith(itemPrefix) && request.headers['start-item'] === home.id) {
		const path = pathname.slice(itemPrefix.length);
		const missing = [
			'/community/people/Robin7/',
			'/absent/',
			'/cms/caf%C3%A9/',
			'/umbraco/openapi/delivery.json/'
		];
		if (missing.some((item) => encodeURIComponent(item) === path)) {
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
