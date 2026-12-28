import { readFile } from 'node:fs/promises';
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
		defaultMetaDescription: 'Meet the River City coding community.',
		footerLinks: [
			{ linkType: 'Content', title: 'Handbook', route: { path: '/handbook/', startItem } }
		],
		socialLinks: [{ linkType: 'External', title: 'Chat', url: 'https://chat.example.test/' }]
	}
};
function block(contentType: string, properties: object) {
	return { content: { id: crypto.randomUUID(), contentType, properties }, settings: null };
}

const handbook = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'page',
	name: 'Community handbook',
	route: { path: '/handbook/', startItem },
	properties: {
		titleTag: null,
		description: null,
		blocks: {
			items: [
				block('richTextEditor', {
					content: {
						markup:
							'<p>Meet our <a href="/team/">members</a>.</p>' +
							'<a href="/join/"><h3>How to join the River City Coders community</h3></a>' +
							'<a href="/"><img src="/media/badge.svg" alt="Club badge"></a>',
						blocks: []
					}
				}),
				block('markdown', { content: '- Join a [club](/clubs/).' }),
				block('markdown', {
					content: [
						'[![](/media/badge.svg)](/club/)',
						'[**![](/media/badge.svg)**](https://events.example.test/meet/?date=today#schedule)',
						'[![](/media/badge.svg)](local/?day=today#agenda)',
						'[![News](/media/badge.svg)](/news/)',
						'[![](/media/badge.svg "Gallery")](/gallery/)',
						'[![](/media/badge.svg) Team](/team/)',
						'[**<pre>Details</pre>**](/details/)',
						'<a name="agenda" href="/agenda/"> &#8203; </a>'
					].join('\n\n')
				})
			]
		}
	}
};
const accountPages = [
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'register',
		name: 'Join',
		route: { path: '/join/', startItem },
		properties: { codeOfConductPage: handbook }
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'profile',
		name: 'My account',
		route: { path: '/account/', startItem }
	},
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
		aboutText: 'Read the [handbook](/handbook/) before your first meeting.',
		websiteUrl: 'https://go.example.test/rivercitycommunityprogrammingworkshopsandmeetups',
		linkedInUrl: 'https://social.example.test/club',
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
const company = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'company',
	name: 'River Tools',
	route: { path: '/tools/', startItem },
	properties: {
		featuredEmbed: '<p>Meet the <a href="/team/">team</a>.</p>',
		aboutText: 'We sponsor the [Go Club](/clubs/go/).',
		websiteUrl: 'https://tools.example.test/rivercitycommunityprogrammingworkshopsandmeetups',
		linkedInUrl: 'https://social.example.test/tools'
	}
};
const job = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'job',
	name: 'Go developer',
	createDate: '2026-01-01T12:00:00',
	route: { path: '/tools/developer/', startItem },
	properties: {
		location: 'River City',
		jobDescription: { markup: '<p>See the <a href="/tools/">company profile</a>.</p>', blocks: [] },
		applyURL: 'https://jobs.example.test/apply'
	}
};
const event = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'event',
	name: 'Dev Night',
	route: { path: '/events/dev-night/', startItem },
	properties: { date: '2099-01-01T18:00:00' }
};
const presentation = {
	...contentDefaults,
	id: crypto.randomUUID(),
	contentType: 'presentation',
	name: 'Profiling Go',
	route: { path: '/events/dev-night/go/', startItem },
	properties: {
		meetupURL: 'https://meetup.example.test/go',
		group: [group],
		presenters: { items: [block('presenterPicker', { member: leader })] }
	}
};
const pages = [
	home,
	handbook,
	{
		...handbook,
		id: crypto.randomUUID(),
		name: 'Club handbook',
		route: { path: '/other/', startItem }
	},
	company,
	job,
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'company',
		name: 'Pied Piper',
		route: { path: '/piper/', startItem },
		properties: {
			headline: 'Pied Piper',
			websiteUrl: 'https://piper.example.test/',
			image: [
				{
					id: crypto.randomUUID(),
					mediaType: 'umbracoMediaVectorGraphics',
					name: 'Pied Piper',
					url: '/media/badge.svg',
					properties: {}
				}
			]
		}
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'about',
		name: 'About',
		route: { path: '/about/', startItem },
		properties: {
			blocks: {
				items: [
					block('hero', {
						heading: 'Come to a River City Coders workshop',
						introduction: 'Bring a project and meet other local developers.',
						button: [
							{
								linkType: 'Content',
								title: 'Read our community handbook for new members',
								route: handbook.route
							}
						]
					})
				]
			}
		}
	},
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
		contentType: 'jobs',
		name: 'Jobs',
		route: { path: '/jobs/', startItem }
	},
	{
		...contentDefaults,
		id: crypto.randomUUID(),
		contentType: 'leadership',
		name: 'Leadership',
		route: { path: '/leaders/', startItem },
		properties: { officers: [leader], boardOfDirectors: [leader] }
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

	const signedIn = request.headers.cookie === '.AspNetCore.Identity.Application=member';
	if (request.method === 'POST' && request.url === '/api/account/image') {
		if (signedIn && request.headers['requestverificationtoken'] === requestToken) {
			request.resume();
			return Response.json({ imageToken: 'fictional-image' });
		}
		return;
	}

	if (request.method !== 'GET') {
		return;
	}

	if (signedIn && request.url === '/api/account/profile') {
		return Response.json({
			email: 'robin@example.test',
			aboutText: 'I lead the [Go Club](/clubs/go/).',
			skillOptions: [{ key: crypto.randomUUID(), label: 'Go' }],
			skills: [],
			groupOptions: [],
			groups: []
		});
	}

	if (request.url === '/api/account/session') {
		if (request.headers.cookie === '.AspNetCore.Identity.Application=fictional') {
			return new Response(null, { status: 503 });
		}
		if (signedIn) {
			return Response.json({ name: leader.name, requestToken });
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
			linkedInUrl: 'https://social.example.test/robin',
			facebookUrl: null,
			instagramUrl: null,
			youTubeUrl: null,
			aboutText:
				'<p>I lead the <a href="/clubs/go/">Go Club</a>. Visit ' +
				'<a href="https://springfielddevelopers.example.test/">https://springfielddevelopers.example.test</a>.</p>',
			skills: []
		});
	}

	if (request.url === '/media/badge.svg') {
		const badge = await readFile('tests/fixtures/storybook/pied-piper.svg', 'utf8');
		return new Response(badge, { headers: { 'content-type': 'image/svg+xml' } });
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

		if (scope === `ancestors:${job.id}`) {
			return Response.json({ items: [company], total: 1 });
		}

		if (scope === `descendants:${home.id}` && filter === 'contentType:companies,company,job') {
			return Response.json({ items: [company, job], total: 2 });
		}

		if (
			scope === `descendants:${home.id}` &&
			filter === 'contentType:event,memberProfile,companies,company,directory'
		) {
			return Response.json({ items: [event, memberProfile], total: 2 });
		}

		if (scope === `children:${event.id}` && filter === 'contentType:presentation') {
			return Response.json({ items: [presentation], total: 1 });
		}

		if (scope === `children:${groups.id}` && filter === 'contentType:group') {
			return Response.json({ items: [group], total: 1 });
		}

		if (
			scope === `descendants:${home.id}` &&
			(filter === 'contentType:memberProfile' ||
				filter === 'contentType:event,directory,memberProfile')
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
