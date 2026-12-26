import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';

const env = registerHooks({
	resolve(specifier, context, next) {
		if (specifier === '$app/env/private')
			return {
				shortCircuit: true,
				url: 'data:text/javascript,export const CMS_URL="http://cms.test"'
			};
		return next(specifier, context);
	}
});
const { getCollection, getContent, getPageByPath, getSiteSettings } =
	await import('../../src/lib/server/api/content.ts');
const { loadDirectory } = await import('../../src/lib/server/pages/directory.ts');
const { cachedContent } = await import('../../src/lib/server/api/cached-content.ts');
env.deregister();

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

test('requires one published Home root and one Site Settings document', async (t) => {
	const request = t.mock.method(globalThis, 'fetch');
	async function read(items: unknown[], total = items.length) {
		request.mock.mockImplementation(async () =>
			Response.json({ items, total }, { headers: { 'cache-control': 'no-store' } })
		);
		return (await getSiteSettings()).data;
	}

	const published = { siteName: 'Published', homeId, homeUrl: '/' };
	assert.deepEqual(await read([home, settings]), published);
	assert.deepEqual(await read([settings, home]), published);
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

test('the published Home GUID scopes both the Delivery request and the page cache', async (t) => {
	const other = crypto.randomUUID();
	const requested: (string | null)[] = [];
	t.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
		const id = new Headers(options.headers).get('Start-Item');
		requested.push(id);
		return Response.json({ ...page, route: { path: '/same/', startItem: { id } } });
	});
	await getPageByPath(home.id, '/same/');
	await getPageByPath(home.id, '/same/');
	await getPageByPath(other, '/same/');
	assert.deepEqual(requested, [home.id, other]);
});

test('a different tree evicts the page and throws a 404 instead of triggering profile fallback', async (t) => {
	let now = 100;
	t.mock.method(performance, 'now', () => now);
	let item = page;
	t.mock.method(globalThis, 'fetch', async () => Response.json(item));
	const read = () => getPageByPath(homeId, '/tree/');
	assert.deepEqual((await read()).data, page);
	now += 61_000;
	item = {
		...page,
		route: { ...page.route, startItem: { ...startItem, id: crypto.randomUUID() } }
	};
	assert.deepEqual((await read()).data, page);
	await setImmediate();
	await assert.rejects(read(), { status: 404 });
});

test('rejects invalid dates and routing metadata before caching pages and collections', async (t) => {
	let item: unknown;
	t.mock.method(globalThis, 'fetch', async (url: string) =>
		Response.json(url.includes('take=') ? { items: [item], total: 1 } : item)
	);
	for (item of [
		{ ...page, id: 'invalid' },
		{ ...page, route: true },
		{ ...page, contentType: 'job' },
		{ ...job, createDate: '2026-01-02[u-ca=hebrew]' },
		{ ...event, properties: { date: '+275760-09-13T23:00:00' } },
		{ ...job, route: { ...page.route, path: null } },
		{ ...job, route: { ...page.route, path: '/', queryString: '/bad' } },
		{ ...sponsor, name: null },
		{ ...page, contentType: 'group', route: { ...page.route, path: null } },
		{ ...page, route: {} },
		{ ...page, route: { path: '/published/' } },
		{ ...page, route: { ...page.route, startItem: { id: 42 } } },
		{ ...page, route: { ...page.route, path: 42 } },
		{ ...page, route: { ...page.route, path: '//bad' } },
		{ ...page, route: { ...page.route, queryString: {} } }
	]) {
		await assert.rejects(getPageByPath(homeId, '/route/'), { status: 502 });
		await assert.rejects(getContent({ take: 2 }), { status: 502 });
	}

	item = settings;
	await assert.rejects(getPageByPath(homeId, '/route/'), { status: 502 });
	assert.deepEqual((await getContent({ take: 2 })).data, { items: [settings], total: 1 });
});

test('rejects pages beyond the requested limit or remaining total but allows removals', async (t) => {
	const read = () => getContent({ skip: 1, take: 1 });
	let result = { items: [page, page], total: 3 };
	t.mock.method(globalThis, 'fetch', async () => Response.json(result));
	await assert.rejects(read(), { status: 502 });
	result = { items: [page], total: 1 };
	await assert.rejects(read(), { status: 502 });
	result = empty;
	assert.deepEqual((await read()).data, empty);
});

test('accepts undated events and non-sponsors without routes', async (t) => {
	const route = { ...page.route, path: null };
	const items = [
		{ ...page, contentType: 'event', route, properties: { date: null } },
		{ ...page, contentType: 'company', route, properties: { isFoundingSponsor: true } }
	];
	const result = { items, total: items.length };
	t.mock.method(globalThis, 'fetch', async () => Response.json(result));
	assert.deepEqual((await getContent({ take: 3 })).data, result);
});

for (const [header, value] of [
	['cache-control', 'private'],
	['cache-control', 'no-store'],
	['cache-control', 'no-cache'],
	['set-cookie', 'session=value']
]) {
	test(`malformed responses with ${header}: ${value} evict public content`, async (t) => {
		let now = 100;
		t.mock.method(performance, 'now', () => now);
		let next = () => Response.json(page);
		t.mock.method(globalThis, 'fetch', async () => next());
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

for (const { name, read, good, malformed, replacement, expected } of [
	{
		name: 'page',
		read: async () => (await getPageByPath(homeId, '/published/')).data,
		good: page,
		malformed: { ...page, name: null },
		replacement: { ...page, name: 'Updated' }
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
		name: 'skills',
		read: () => loadDirectory('home', new URL('http://site.test/')),
		good: [{ id: 1, name: 'Published' }],
		malformed: [{ id: 0, name: 'Invalid' }],
		replacement: [],
		expected: { total: 0, filters: [], members: [], registerUrl: undefined }
	}
]) {
	test(`${name} rejects malformed reads, keeps stale data and accepts a valid refresh`, async (t) => {
		let now = 100;
		t.mock.method(performance, 'now', () => now);
		let next = () => new Response(null);
		t.mock.method(globalThis, 'fetch', async (url: string) => {
			if (url.includes('contentType%3Aregister')) return Response.json(empty);
			if (url.includes('skip=0')) return Response.json({ items: [page], total: 2 });
			if (url.includes('/directory/search')) return Response.json([]);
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

test('an HTML outage remains a service failure', async (t) => {
	t.mock.method(globalThis, 'fetch', async () => new Response('<html>', { status: 503 }));
	await assert.rejects(getCollection({ filter: ['contentType:page'] }), { status: 503 });
});

function response(data: string | null, status = 200, headers?: HeadersInit) {
	return { status, headers: new Headers(headers), data };
}

test('serves stale pages through outages, retries and replaces them after recovery', async (t) => {
	let now = 100;
	t.mock.method(performance, 'now', () => now);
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
		if (++calls === 1) throw new Error('offline');
		return calls === 2 ? response('offline', 503) : response('recovered');
	});
	await assert.rejects(read(), /offline/);
	assert.equal((await read()).status, 503);
	assert.equal((await read()).data, 'recovered');
});

test('drops stale content after removal, revoked access or a private response', async (t) => {
	let now = 100;
	t.mock.method(performance, 'now', () => now);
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
