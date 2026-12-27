import type {
	EventContentModel,
	GroupContentResponseModel
} from '#lib/server/api/generated/delivery.ts';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test, vi } from 'vitest';
import {
	getCollection,
	getContent,
	getPageByPath,
	getSiteSettings
} from '../../src/lib/server/api/content.ts';
import { devNight } from '../../src/lib/server/pages/dev-night.ts';
import { groupDetails } from '../../src/lib/server/pages/groups.ts';
import { getSkillFilters } from '../../src/lib/server/pages/directory.ts';
import { cachedContent } from '../../src/lib/server/api/cached-content.ts';
import { accountLinks } from '../../src/lib/server/pages/account-links.ts';
import { loadMemberProfile } from '../../src/lib/server/pages/profile.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'http://cms.test' }));

const homeId = crypto.randomUUID();
const startItem = { id: homeId, path: 'renamed' };
const home = { contentType: 'home', id: homeId, route: { path: '/', startItem } };
const page = {
	id: crypto.randomUUID(),
	contentType: 'page',
	name: 'Published',
	route: { path: '/published/', startItem }
};
const job = { ...page, contentType: 'job', createDate: '2026-01-02T00:01:00-06:00' };
const event = { ...page, contentType: 'event' };
const sponsor = { ...page, contentType: 'company', properties: { isSponsor: true } };
const empty = { items: [], total: 0 };
const settings = {
	id: crypto.randomUUID(),
	contentType: 'siteSettings',
	route: { path: null, startItem },
	properties: { siteName: 'Published' }
};

function withSiteMetadata(metadata: object) {
	return { ...settings, properties: { ...settings.properties, ...metadata } };
}

test('requires one published Home root and one Site Settings document', async () => {
	const request = vi.spyOn(globalThis, 'fetch');
	async function read(items: unknown[], total = items.length) {
		request.mockImplementation(async () =>
			Response.json({ items, total }, { headers: { 'cache-control': 'no-store' } })
		);
		return (await getSiteSettings()).data;
	}

	const published = { siteName: 'Published', homeId, homeUrl: '/' };
	assert.deepEqual(await read([home, settings]), published);
	assert.deepEqual(await read([settings, home]), published);
	const defaults = { titleTemplate: null, defaultMetaDescription: null, defaultSocialImage: null };
	assert.deepEqual(await read([home, withSiteMetadata(defaults)]), { ...published, ...defaults });
	for (const invalid of [
		{ defaultMetaDescription: false },
		{ newsletterHeading: 42 },
		{ newsletterDescription: {} },
		{ defaultSocialImage: [{ mediaType: 'Image', url: 1 }] }
	]) {
		await assert.rejects(read([home, withSiteMetadata(invalid)]), { status: 502 });
	}
	assert.deepEqual(
		await read([{ ...home, route: { ...home.route, path: null } }, settings]),
		published
	);
	assert.equal(await read([home]), null);
	assert.equal(await read([settings]), null);
	assert.equal(await read([settings, settings]), null);
	assert.equal(await read([home, home]), null);
	assert.equal(await read([home, settings], 3), null);
	assert.equal(await read([{ ...home, id: crypto.randomUUID() }, settings]), null);

	await assert.rejects(read([{ ...home, id: 'tags' }, settings]), { status: 502 });
	await assert.rejects(read([{ ...home, route: { ...home.route, path: '//bad' } }, settings]), {
		status: 502
	});
	await assert.rejects(read([home, { ...settings, properties: { siteName: 42 } }]), {
		status: 502
	});
});

test('account links use one public route lookup for the published Home children', async () => {
	const items = [
		{
			...page,
			contentType: 'login',
			route: { startItem, path: '/sign-in/', queryString: '?a=1&b=%2F' }
		},
		{ ...page, contentType: 'register', route: { startItem, path: '/join/' } },
		{ ...page, contentType: 'profile', route: { startItem, path: '/settings/' } },
		{ ...page, contentType: 'forgottenPassword', route: { startItem, path: '/recover/' } },
		{ ...page, contentType: 'resetPassword', route: { startItem, path: '/choose/' } }
	];
	const request = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
		const params = new URL(new Request(input).url).searchParams;
		assert.equal(params.get('fetch'), `children:${homeId}`);
		assert.deepEqual(params.getAll('filter'), [
			'contentType:login,register,profile,forgottenPassword,resetPassword'
		]);
		assert.equal(params.get('fields'), 'route');
		const headers = new Headers(init?.headers);
		assert.equal(headers.has('Preview'), false);
		assert.equal(headers.has('Cookie'), false);
		return Response.json(
			{ items, total: items.length },
			{ headers: { 'cache-control': 'no-store' } }
		);
	});

	assert.deepEqual(await accountLinks(homeId), {
		login: '/sign-in/?a=1&b=%2F',
		register: '/join/',
		profile: '/settings/',
		forgottenPassword: '/recover/',
		resetPassword: '/choose/'
	});
	assert.equal(request.mock.calls.length, 1);
});

test('account links omit missing, ambiguous and unrelated routes without guessing paths', async () => {
	const otherRoot = { ...startItem, id: crypto.randomUUID() };
	const items = [
		{ ...page, contentType: 'login' },
		{ ...page, contentType: 'register', route: { startItem, path: '/join/' } },
		{ ...page, contentType: 'register', route: { startItem, path: '/another/' } },
		{ ...page, contentType: 'profile', route: { startItem: otherRoot, path: '/settings/' } },
		{ ...page, contentType: 'memberProfile' },
		{ ...page, contentType: 'resetPassword', route: { startItem, path: null } }
	];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
		Response.json({ items, total: items.length }, { headers: { 'cache-control': 'no-store' } })
	);

	assert.deepEqual(await accountLinks(homeId), { login: '/published/' });
});

test('account links reject unsafe paths and invalid query suffixes', async () => {
	const request = vi.spyOn(globalThis, 'fetch');
	async function read(path: string, queryString = '') {
		const login = { ...page, contentType: 'login', route: { startItem, path, queryString } };
		request.mockImplementation(async () =>
			Response.json({ items: [login], total: 1 }, { headers: { 'cache-control': 'no-store' } })
		);
		return accountLinks(homeId);
	}

	assert.deepEqual(await read('/sign-in/', '/other/'), {});
	assert.deepEqual(await read('/sign-in/../other/'), {});
	assert.deepEqual(await read('/sign-in//other/'), {});
	await assert.rejects(read('//other.test/'), { status: 502 });
	await assert.rejects(read('/sign-in/', '?a=\\bad'), { status: 502 });
});

test('the published Home GUID scopes both the Delivery request and the page cache', async () => {
	const other = crypto.randomUUID();
	const requested: (string | null)[] = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, options) => {
		const id = new Headers(options?.headers).get('Start-Item');
		requested.push(id);
		return Response.json({ ...page, route: { path: '/same/', startItem: { id } } });
	});
	await getPageByPath(home.id, '/same/');
	await getPageByPath(home.id, '/same/');
	await getPageByPath(other, '/same/');
	assert.deepEqual(requested, [home.id, other]);
});

test('a different tree evicts the page and throws a 404 instead of triggering profile fallback', async () => {
	let now = 100;
	vi.spyOn(performance, 'now').mockImplementation(() => now);
	let item: unknown = page;
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(item));
	const read = () => getPageByPath(homeId, '/tree/');
	assert.deepEqual((await read()).data, page);
	now += 61_000;
	item = {
		...page,
		route: { path: null, startItem: { ...startItem, id: crypto.randomUUID() } }
	};
	assert.deepEqual((await read()).data, page);
	await setImmediate();
	await assert.rejects(read(), { status: 404 });
});

test('a published profile root without a trailing slash resolves its virtual child', async () => {
	const paths: string[] = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const url = new Request(input).url;
		paths.push(decodeURIComponent(new URL(url).pathname));
		if (url.includes('/api/members/')) {
			return new Response(null, { status: 404 });
		}
		return Response.json({
			...page,
			contentType: 'memberProfile',
			route: { path: '/club/People', startItem }
		});
	});
	await assert.rejects(loadMemberProfile(homeId, '/club/People/MiXeD42/'), { status: 404 });
	assert.deepEqual(paths, [
		'/umbraco/delivery/api/v2/content/item//club/People/',
		'/api/members/MiXeD42'
	]);
});

test('malformed hero and card text never replace published blocks', async () => {
	const block = (contentType: string, properties: unknown) => ({
		content: { contentType, properties }
	});
	let items: unknown[] = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
		Response.json({ ...page, properties: { blocks: { items } } })
	);
	const read = () => getPageByPath(homeId, '/blocks/');
	items = [block('hero', { introduction: 1 })];
	await assert.rejects(read(), { status: 502 });
	items = [block('cardGrid', { cards: { items: [block('card', { description: {} })] } })];
	await assert.rejects(read(), { status: 502 });
	items = [block('hero', { introduction: null })];
	assert.equal((await read()).status, 200);
});

test('rejects malformed content before caching pages and collections', async () => {
	const request = vi.spyOn(globalThis, 'fetch');
	function respondWith(item: unknown) {
		request.mockImplementation(async (input) => {
			const url = new Request(input).url;
			return Response.json(url.includes('take=') ? { items: [item], total: 1 } : item);
		});
	}

	const invalidPresenter = { content: { contentType: 7 } };
	const invalidGuest = {
		content: {
			contentType: 'nonMemberPresenter',
			properties: { profileImage: [{ url: 7 }] }
		}
	};
	const cases = {
		'invalid content ID': { ...page, id: 'invalid' },
		'boolean route': { ...page, route: true },
		'null page block': { ...page, properties: { blocks: { items: [null] } } },
		'array page title': { ...page, properties: { titleTag: [] } },
		'numeric About description': { ...page, contentType: 'about', properties: { description: 1 } },
		'boolean directory title': {
			...page,
			contentType: 'directory',
			properties: { titleTag: false }
		},
		'object profile social image URL': {
			...page,
			contentType: 'memberProfile',
			properties: { OgImage: [{ mediaType: 'Image', url: {} }] }
		},
		'null navigation block': {
			...settings,
			properties: { ...settings.properties, mainNavigation: { items: [null] } }
		},
		'numeric presenter content type': {
			...page,
			contentType: 'presentation',
			properties: { presenters: { items: [invalidPresenter] } }
		},
		'numeric guest image URL': {
			...page,
			contentType: 'presentation',
			properties: { presenters: { items: [invalidGuest] } }
		},
		'non-array officers': { ...page, contentType: 'leadership', properties: { officers: {} } },
		'null group leader': { ...page, contentType: 'group', properties: { leaders: [null] } },
		'null presenter block': {
			...page,
			contentType: 'presentation',
			properties: { presenters: { items: [null] } }
		},
		'missing job creation date': { ...page, contentType: 'job' },
		'non-ISO job calendar': { ...job, createDate: '2026-01-02[u-ca=hebrew]' },
		'event date outside CMS range': { ...event, properties: { date: '+275760-09-13T23:00:00' } },
		'null job path': { ...job, route: { ...page.route, path: null } },
		'job query starting with a slash': {
			...job,
			route: { ...page.route, path: '/', queryString: '/bad' }
		},
		'null sponsor name': { ...sponsor, name: null },
		'null group path': { ...page, contentType: 'group', route: { ...page.route, path: null } },
		'empty route': { ...page, route: {} },
		'missing start item': { ...page, route: { path: '/published/' } },
		'numeric start item ID': { ...page, route: { ...page.route, startItem: { id: 42 } } },
		'numeric path': { ...page, route: { ...page.route, path: 42 } },
		'protocol-relative path': { ...page, route: { ...page.route, path: '//bad' } },
		'object query string': { ...page, route: { ...page.route, queryString: {} } }
	};

	const readPage = () => getPageByPath(homeId, '/route/');
	const readCollection = () => getContent({ take: 2 });
	for (const [name, item] of Object.entries(cases)) {
		respondWith(item);
		await assert.rejects(readPage(), { status: 502 }, `page: ${name}`);
		await assert.rejects(readCollection(), { status: 502 }, `collection: ${name}`);
	}

	respondWith(settings);
	await assert.rejects(readPage(), { status: 502 }, 'page: settings without a path');
	assert.deepEqual((await readCollection()).data, { items: [settings], total: 1 });
});

test('rejects pages beyond the requested limit or remaining total but allows removals', async () => {
	const read = () => getContent({ skip: 1, take: 1 });
	let result = { items: [page, page], total: 3 };
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(result));
	await assert.rejects(read(), { status: 502 });
	result = { items: [page], total: 1 };
	await assert.rejects(read(), { status: 502 });
	result = empty;
	assert.deepEqual((await read()).data, empty);
});

test('accepts undated events and non-sponsors without routes', async () => {
	const route = { ...page.route, path: null };
	const items = [
		{ ...page, contentType: 'event', route, properties: { date: null } },
		{ ...page, contentType: 'company', route, properties: { isFoundingSponsor: true } }
	];
	const result = { items, total: items.length };
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(result));
	assert.deepEqual((await getContent({ take: 3 })).data, result);
});

for (const [header, value] of [
	['cache-control', 'private'],
	['cache-control', 'no-store'],
	['cache-control', 'no-cache'],
	['set-cookie', 'session=value']
]) {
	test(`malformed responses with ${header}: ${value} evict public content`, async () => {
		let now = 100;
		vi.spyOn(performance, 'now').mockImplementation(() => now);
		let next = () => Response.json(page);
		vi.spyOn(globalThis, 'fetch').mockImplementation(async () => next());
		const read = () => getPageByPath(homeId, '/private/');

		for (const body of ['{}', '', '{', 'null', JSON.stringify({ ...page, route: {} })]) {
			next = () => Response.json(page);
			assert.deepEqual((await read()).data, page);
			now += 61_000;
			next = () => new Response(body, { headers: { [header]: value } });
			assert.deepEqual((await read()).data, page);
			await setImmediate();
			await assert.rejects(read(), { status: 502 });
		}
	});
}

const clubRoute = { startItem, path: '/club/' };

for (const { name, read, good, malformed, replacement, expected } of [
	{
		name: 'page',
		read: async () => (await getPageByPath(homeId, '/published/')).data,
		good: page,
		malformed: { ...page, name: null },
		replacement: { ...page, name: 'Updated' }
	},
	{
		name: 'page metadata',
		read: async () => (await getPageByPath(homeId, '/metadata/')).data,
		good: {
			...page,
			properties: { titleTag: 'Published title', description: 'Published summary' }
		},
		malformed: { ...page, properties: { description: {} } },
		replacement: { ...page, properties: { titleTag: null, description: null, OgImage: null } }
	},
	{
		name: 'social image URL',
		read: async () => (await getPageByPath(homeId, '/social-image/')).data,
		good: {
			...page,
			properties: { OgImage: [{ mediaType: 'Image', url: '/published.jpg' }] }
		},
		malformed: { ...page, properties: { OgImage: [{ mediaType: 'Image' }] } },
		replacement: { ...page, properties: { OgImage: [{ mediaType: 'Image', url: null }] } }
	},
	{
		name: 'route only',
		read: async () => (await getPageByPath(homeId, '/published/', { fields: 'route' })).data,
		good: page,
		malformed: { ...page, route: { path: '/published/' } },
		replacement: { ...page, name: 'Updated' }
	},
	{
		name: 'direct collection',
		read: async () => (await getContent({ take: 1 })).data,
		good: { items: [page], total: 1 },
		malformed: { items: [{ ...page, route: { ...page.route, path: 3 } }], total: 1 },
		replacement: empty
	},
	{
		name: 'job date',
		read: async () => (await getContent({ filter: ['contentType:job'] })).data,
		good: { items: [job], total: 1 },
		malformed: { items: [{ ...job, createDate: '2026-02-30T12:00:00' }], total: 1 },
		replacement: empty
	},
	{
		name: 'job link',
		read: async () => (await getContent({ filter: ['contentType:company,job'] })).data,
		good: { items: [job], total: 1 },
		malformed: {
			items: [{ ...job, route: { ...job.route, queryString: '?ref=\\bad' } }],
			total: 1
		},
		replacement: empty
	},
	{
		name: 'event date',
		read: async () => (await getContent({ filter: ['contentType:event'] })).data,
		good: { items: [{ ...event, properties: { date: '2026-02-01T18:00:00' } }], total: 1 },
		malformed: { items: [{ ...event, properties: { date: 'invalid' } }], total: 1 },
		replacement: empty
	},
	{
		name: 'sponsor route',
		read: async () => (await getContent({ filter: ['contentType:company'] })).data,
		good: { items: [sponsor], total: 1 },
		malformed: { items: [{ ...sponsor, route: { ...page.route, path: null } }], total: 1 },
		replacement: empty
	},
	{
		name: 'later collection page',
		read: () => getCollection({}),
		good: { items: [page], total: 2 },
		malformed: { items: [], total: 2 },
		replacement: { items: [], total: 1 },
		expected: [page]
	},
	{
		name: 'site settings',
		read: async () => (await getSiteSettings()).data,
		good: { items: [settings, home], total: 2 },
		malformed: { items: [settings] },
		replacement: { items: [{ ...settings, properties: { siteName: 'Updated' } }, home], total: 2 },
		expected: { siteName: 'Updated', homeId, homeUrl: '/' }
	},
	{
		name: 'Home query string',
		read: async () => (await getSiteSettings()).data,
		good: { items: [settings, home], total: 2 },
		malformed: {
			items: [settings, { ...home, route: { ...clubRoute, queryString: '../other/' } }],
			total: 2
		},
		replacement: {
			items: [settings, { ...home, route: { ...clubRoute, queryString: '?a=1&b=%2F' } }],
			total: 2
		},
		expected: { ...settings.properties, homeId, homeUrl: '/club/?a=1&b=%2F' }
	},
	{
		name: 'site metadata',
		read: async () => (await getSiteSettings()).data,
		good: { items: [home, withSiteMetadata({ titleTemplate: '{pageTitle}' })], total: 2 },
		malformed: { items: [home, withSiteMetadata({ titleTemplate: 1 })], total: 2 },
		replacement: { items: [home, withSiteMetadata({ defaultMetaDescription: 'New' })], total: 2 },
		expected: { ...settings.properties, defaultMetaDescription: 'New', homeId, homeUrl: '/' }
	},
	{
		name: 'skills',
		read: async () => (await getSkillFilters()).data,
		good: [{ id: 1, name: 'Published' }],
		malformed: [{ id: 0, name: 'Invalid' }],
		replacement: []
	}
]) {
	test(`${name} rejects malformed reads, keeps stale data and accepts a valid refresh`, async () => {
		let now = 100;
		vi.spyOn(performance, 'now').mockImplementation(() => now);
		let next = () => new Response(null);
		vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
			if (new Request(input).url.includes('skip=0')) {
				return Response.json({ items: [page], total: 2 });
			}
			return next();
		});

		await assert.rejects(read(), { status: 502 });
		next = () => Response.json(malformed);
		await assert.rejects(read(), { status: 502 });
		next = () => Response.json(good);
		const original = await read();
		now += 61_000;
		next = () => Response.json(malformed);
		await read();
		await setImmediate();
		assert.deepEqual(await read(), original);

		now += 6_000;
		next = () => new Response('{');
		await read();
		await setImmediate();
		assert.deepEqual(await read(), original);

		now += 6_000;
		next = () => Response.json(replacement);
		await read();
		await setImmediate();
		assert.deepEqual(await read(), expected === undefined ? replacement : expected);

		now += 61_000;
		next = () => Response.json(malformed, { headers: { 'cache-control': 'private' } });
		await read();
		await setImmediate();
		await assert.rejects(read(), { status: 502 });
	});
}

const group: GroupContentResponseModel = {
	...page,
	id: crypto.randomUUID(),
	contentType: 'group',
	createDate: '',
	updateDate: '',
	cultures: null,
	properties: {}
};

const upcoming: EventContentModel = {
	...page,
	id: crypto.randomUUID(),
	contentType: 'event',
	createDate: '',
	updateDate: '',
	properties: { date: '2099-01-01T18:00:00' }
};

function collection(items: unknown[], total = items.length) {
	return Response.json({ items, total });
}

test('Dev Night requests children of the next event with Meetup links', async () => {
	const meetup = 'https://meetup.test/opening';
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const params = new URL(new Request(input).url).searchParams;
		assert.equal(params.get('fetch'), `children:${upcoming.id}`);
		assert.deepEqual(params.getAll('filter'), ['contentType:presentation']);
		assert.equal(params.get('fields'), 'properties[group,presenters,meetupURL]');
		return collection([
			{ ...page, contentType: 'presentation', properties: { meetupURL: meetup } }
		]);
	});

	const night = await devNight([upcoming]);
	assert.equal(night?.talks[0]?.meetup, meetup);
});

const guest = {
	content: { contentType: 'nonMemberPresenter', properties: { presenterName: 'Guest' } }
};

test('group talks follow event dates and preserve CMS order across presentation pages', async () => {
	const first = { ...upcoming, name: 'First' };
	const last = {
		...event,
		id: crypto.randomUUID(),
		name: 'Last',
		properties: { date: '2099-04-01T18:00:00' }
	};
	const expired = {
		...event,
		id: crypto.randomUUID(),
		properties: { date: '2000-01-01T18:00:00' }
	};
	const member = { name: 'Ada', imageUrl: '/media/ada.jpg', tags: ['Volunteer'] };
	const picker = { content: { contentType: 'presenterPicker', properties: { member } } };
	const presenters = { items: [picker, guest] };
	const properties = { group: [{ id: group.id }], parentEventId: first.id };
	const otherGroup = [{ id: crypto.randomUUID() }];
	const talks = [
		{ name: 'Later', properties: { ...properties, parentEventId: last.id } },
		{ name: 'Opening', properties: { ...properties, presenters } },
		{ name: 'Other group', properties: { ...properties, group: otherGroup } },
		{ name: 'Closing', properties }
	].map((talk) => ({
		...talk,
		id: crypto.randomUUID(),
		contentType: 'presentation',
		route: page.route
	}));

	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const params = new URL(new Request(input).url).searchParams;
		if (params.get('fetch') === `descendants:${homeId}`) {
			return collection([last, expired, first]);
		}
		assert.equal(params.get('fetch'), `eventPresentations:${first.id},${last.id}`);
		assert.deepEqual(params.getAll('filter'), ['contentType:presentation']);
		assert.deepEqual(params.getAll('sort'), ['sortOrder:asc']);
		assert.equal(params.get('fields'), 'properties[group,presenters]');
		assert.equal(params.has('cache'), false);
		const skip = Number(params.get('skip'));
		return collection(talks.slice(skip, skip + 2), talks.length);
	});

	const { presentations } = await groupDetails(group);
	assert.deepEqual(presentations, [
		{
			title: 'Opening',
			event: 'First',
			primary: { name: 'Ada', image: 'http://cms.test/media/ada.jpg', tags: ['Volunteer'] },
			names: ['Ada', 'Guest']
		},
		{ title: 'Closing', event: 'First', primary: undefined, names: [] },
		{ title: 'Later', event: 'Last', primary: undefined, names: [] }
	]);
});

test('group presentation requests include at most 40 upcoming events and skip empty batches', async () => {
	const events = Array.from({ length: 41 }, (_, index) => ({
		...upcoming,
		id: crypto.randomUUID(),
		name: `Event ${index + 1}`
	}));
	const ids = events.map(({ id }) => id);
	const fullBatch = `eventPresentations:${ids.slice(0, 40).join(',')}`;
	const lastBatch = `eventPresentations:${ids[40]}`;
	const lastTalk = {
		...page,
		contentType: 'presentation',
		name: 'Final talk',
		properties: {
			group: [{ id: group.id }],
			parentEventId: ids[40],
			presenters: { items: [guest] }
		}
	};
	const expectedTalk = {
		title: 'Final talk',
		event: 'Event 41',
		primary: { name: 'Guest', image: undefined, tags: [] },
		names: ['Guest']
	};
	const request = vi.spyOn(globalThis, 'fetch');
	for (const { count, expected, talks } of [
		{ count: 0, expected: [], talks: [] },
		{ count: 40, expected: [fullBatch], talks: [] },
		{ count: 41, expected: [fullBatch, lastBatch], talks: [expectedTalk] }
	]) {
		const batches: (string | null)[] = [];
		request.mockImplementation(async (input) => {
			const query = new URL(new Request(input).url).searchParams.get('fetch');
			if (query === `descendants:${homeId}`) {
				return collection(events.slice(0, count));
			}
			batches.push(query);
			return collection(query === lastBatch ? [lastTalk] : []);
		});
		const { presentations } = await groupDetails(group);
		assert.deepEqual(batches, expected, `${count} upcoming events`);
		assert.deepEqual(presentations, talks, `talks for ${count} events`);
	}
});

test('group presentation batches omit unpublished events on the next read', async () => {
	const retained = upcoming;
	const removed = { ...retained, id: crypto.randomUUID() };
	let published = [removed, retained];
	const batches: (string | null)[] = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const params = new URL(new Request(input).url).searchParams;
		const query = params.get('fetch');
		if (query === `descendants:${homeId}`) {
			assert.equal(params.has('cache'), false);
			return collection(published);
		}
		batches.push(query);
		return collection([]);
	});

	await groupDetails(group);
	published = [retained];
	await groupDetails(group);
	assert.deepEqual(batches, [
		`eventPresentations:${removed.id},${retained.id}`,
		`eventPresentations:${retained.id}`
	]);
});

for (const { name, items, status } of [
	{ name: 'an empty batch', items: [], status: 200 },
	{ name: 'a batch containing an event', items: [upcoming], status: 502 }
]) {
	test(`group details show a new talk on the next read after ${name}`, async () => {
		const talk = {
			...page,
			contentType: 'presentation',
			name: 'Opening',
			properties: { group: [{ id: group.id }], parentEventId: upcoming.id }
		};
		let batch = collection(items);
		vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
			const query = new URL(new Request(input).url).searchParams.get('fetch');
			return query === `descendants:${homeId}` ? collection([upcoming]) : batch;
		});

		if (status === 200) {
			assert.deepEqual((await groupDetails(group)).presentations, []);
		} else {
			await assert.rejects(groupDetails(group), { status });
		}

		batch = collection([talk]);
		const { presentations } = await groupDetails(group);
		assert.deepEqual(presentations, [
			{ title: talk.name, event: upcoming.name, primary: undefined, names: [] }
		]);
	});
}

test('group talks require a parent in the requested batch and propagate outages', async () => {
	let response = new Response(null, { status: 500 });
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const query = new URL(new Request(input).url).searchParams.get('fetch');
		return query === `descendants:${homeId}` ? collection([upcoming]) : response;
	});
	await assert.rejects(groupDetails(group), { status: 503 });
	response = new Response(null, { status: 400 });
	await assert.rejects(groupDetails(group), { status: 503 });

	for (const parentEventId of [undefined, 'invalid', crypto.randomUUID()]) {
		const properties = { group: [{ id: group.id }], parentEventId };
		response = collection([{ ...page, contentType: 'presentation', properties }]);
		await assert.rejects(groupDetails(group), { status: 502 }, `parent: ${parentEventId}`);
	}
});

test('member pickers follow approval changes without falling back to stale people', async () => {
	const request = vi.spyOn(globalThis, 'fetch');
	const readOfficers = () => getPageByPath(homeId, '/officers/');
	const readGroups = () => getContent({ filter: ['contentType:group'] });
	const readPresentations = () => getContent({ filter: ['contentType:presentation'] });

	const member = { name: 'Ada', tags: [] };
	for (const { name, picks, picker } of [
		{ name: 'approved', picks: [member], picker: { member } },
		{ name: 'revoked', picks: [], picker: {} },
		{ name: 'restored', picks: [member], picker: { member } }
	]) {
		const leadership = { ...page, contentType: 'leadership', properties: { officers: picks } };
		const group = { ...page, contentType: 'group', properties: { leaders: picks } };
		const presenter = { content: { contentType: 'presenterPicker', properties: picker } };
		const presentation = {
			...page,
			contentType: 'presentation',
			properties: { presenters: { items: [presenter] } }
		};
		const groups = { items: [group], total: 1 };
		const presentations = { items: [presentation], total: 1 };

		request.mockImplementation(async (input) => {
			const url = new Request(input).url;
			if (url.includes('item/')) {
				return Response.json(leadership);
			}
			return Response.json(url.includes('presentation') ? presentations : groups);
		});

		assert.deepEqual((await readOfficers()).data, leadership, `officers: ${name}`);
		assert.deepEqual((await readGroups()).data, groups, `groups: ${name}`);
		assert.deepEqual((await readPresentations()).data, presentations, `presentations: ${name}`);
	}

	request.mockImplementation(async () => new Response(null, { status: 503 }));
	assert.equal((await readOfficers()).status, 503, 'officers: offline');
	assert.equal((await readGroups()).status, 503, 'groups: offline');
	assert.equal((await readPresentations()).status, 503, 'presentations: offline');
});

test('discard permanent HTML responses without following redirects', async () => {
	let now = 100;
	vi.spyOn(performance, 'now').mockImplementation(() => now);
	let next = () => Response.json(page);
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
		assert.equal(init?.redirect, 'manual');
		return next();
	});
	for (const status of [301, 410]) {
		const read = () => getPageByPath(homeId, '/moved-' + status + '/');
		next = () => Response.json(page);
		await read();
		now += 61_000;
		next = () => new Response('<html>', { status });
		await read();
		await setImmediate();
		assert.equal((await read()).status, status);
	}
});

test('an HTML outage remains a service failure', async () => {
	vi.spyOn(globalThis, 'fetch').mockImplementation(
		async () => new Response('<html>', { status: 503 })
	);
	await assert.rejects(getCollection({ filter: ['contentType:page'] }), { status: 503 });
});

function response(data: string | null, status = 200, headers?: HeadersInit) {
	return { status, headers: new Headers(headers), data };
}

test('serves stale pages through outages, retries and replaces them after recovery', async () => {
	let now = 100;
	vi.spyOn(performance, 'now').mockImplementation(() => now);
	let next = async () => response('first');
	const read = cachedContent(() => next());
	await read();

	now += 3_600_000;
	next = async () => {
		throw new Error('offline');
	};
	assert.equal((await read()).data, 'first');
	await setImmediate();

	now += 3_600_000;
	next = async () => response('unavailable', 503);
	assert.equal((await read()).data, 'first');
	await setImmediate();

	now += 3_600_000;
	next = async () => response('updated');
	assert.equal((await read()).data, 'first');
	await setImmediate();
	assert.equal((await read()).data, 'updated');
});

test('propagates a cold failure and never caches an error response', async () => {
	let calls = 0;
	const read = cachedContent(async () => {
		calls += 1;
		if (calls === 1) {
			throw new Error('offline');
		}
		return calls === 2 ? response('offline', 503) : response('recovered');
	});
	await assert.rejects(read(), /offline/);
	assert.equal((await read()).status, 503);
	assert.equal((await read()).data, 'recovered');
});

test('drops stale content after removal, revoked access or a private response', async () => {
	let now = 100;
	vi.spyOn(performance, 'now').mockImplementation(() => now);
	for (const result of [
		response(null),
		response('missing', 404),
		response('unauthorized', 401),
		response('forbidden', 403),
		response('private', 200, { 'cache-control': 'private' }),
		response('private', 200, { 'set-cookie': 'session=value' })
	]) {
		let next = response('original');
		const read = cachedContent(async () => next);
		await read();
		now += 61_000;
		next = result;
		assert.equal((await read()).data, 'original');
		await setImmediate();
		next = response('new');
		assert.equal((await read()).data, 'new');
	}
});
