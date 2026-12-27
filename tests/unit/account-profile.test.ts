import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { cookieJar } from './account-cookies.ts';
import { GET } from '../../src/routes/api/account/+server.ts';
import { load } from '../../src/routes/[...path]/+page.server.ts';
import { POST } from '../../src/routes/api/profile/image-process/+server.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'http://cms.test' }));

const origin = 'https://site.test';
const profileUrl = '/my/settings/';
const skill = crypto.randomUUID();
const member = { '.AspNetCore.Identity.Application': 'member' };

function event(request: Request, values: Record<string, string> = member) {
	const { cookies } = cookieJar(values);
	return { request, url: new URL(request.url), cookies } as Parameters<typeof POST>[0];
}

const session = { name: 'Editor', requestToken: 'approved' };
const anonymous = { name: null, requestToken: null };

async function getAccount(query: string, values: Record<string, string> = member) {
	const { cookies } = cookieJar(values);
	const url = new URL('/api/account' + query, origin);
	const response = await GET({
		cookies,
		url,
		setHeaders(_headers: Record<string, string>) {}
	} as Parameters<typeof GET>[0]);
	return response.json();
}

test('only a signed-in editor request reads the private profile', async () => {
	const profile = {
		email: 'editor@example.test',
		image: '/media/avatar.jpg?width=200&height=200',
		skills: [skill],
		skillOptions: [{ key: skill, label: 'Testing', extra: 'private' }],
		groups: [],
		groupOptions: []
	};
	const reads: string[] = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const path = new URL(new Request(input).url).pathname;
		reads.push(path);
		if (path === '/api/account/session') {
			return Response.json({ ...session, extra: 'private' });
		}
		return Response.json({ ...profile, extra: 'private' });
	});

	assert.deepEqual(await getAccount('?profile', {}), anonymous);
	assert.deepEqual(reads, []);

	assert.deepEqual(await getAccount(''), session);
	assert.deepEqual(reads, ['/api/account/session']);

	assert.deepEqual(await getAccount('?profile'), {
		...session,
		profile: {
			...profile,
			image: 'http://cms.test' + profile.image,
			skillOptions: [{ key: skill, label: 'Testing' }]
		}
	});
	assert.deepEqual(reads, ['/api/account/session', '/api/account/session', '/api/account/profile']);
});

test('an expired session skips the profile and does not issue an anonymous token', async () => {
	const read = vi
		.spyOn(globalThis, 'fetch')
		.mockImplementation(async () => Response.json(anonymous));
	assert.deepEqual(await getAccount('?profile'), anonymous);
	assert.equal(read.mock.calls.length, 1);
	assert.equal(read.mock.calls[0][0], 'http://cms.test/api/account/session');
});

test('losing access during the profile read discards the member name and token', async () => {
	let status = 401;
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		if (new Request(input).url.endsWith('/session')) {
			return Response.json(session);
		}
		return new Response(null, { status });
	});

	assert.deepEqual(await getAccount('?profile'), anonymous);
	status = 403;
	assert.deepEqual(await getAccount('?profile'), anonymous);
});

test('malformed and unavailable profile reads are not anonymous sessions', async () => {
	let profile = Response.json({});
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		if (new Request(input).url.endsWith('/session')) {
			return Response.json(session);
		}
		return profile;
	});

	await assert.rejects(getAccount('?profile'), { status: 502 });
	profile = new Response(null, { status: 500 });
	await assert.rejects(getAccount('?profile'), { status: 503 });
});

test('the page load only marks the published editor and never reads the account', async () => {
	const homeId = crypto.randomUUID();
	const page = {
		id: crypto.randomUUID(),
		name: 'Settings',
		contentType: 'profile',
		createDate: '2026-01-02T00:00:00',
		updateDate: '2026-01-02T00:00:00',
		cultures: null,
		properties: {},
		route: { path: profileUrl, startItem: { id: homeId, path: 'club' } }
	};
	const reads: string[] = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		reads.push(new URL(new Request(input).url).pathname);
		return Response.json(page);
	});
	const { request, url, cookies } = event(new Request(origin + profileUrl));
	async function visit(published?: string) {
		const result = await load({
			request,
			url,
			cookies,
			parent: async () => ({ homeId, accountLinks: { profile: published } })
		} as Parameters<typeof load>[0]);
		assert.equal(result.contentType, 'profile');
		assert.ok(!('session' in result));
		return result.profileEditor;
	}
	assert.equal(await visit(), false);
	assert.equal(await visit('/other/'), false);
	assert.equal(await visit(profileUrl + '?from=club'), true);
	assert.ok(reads.every((path) => !path.startsWith('/api/account/')));
});

const headers = { origin, RequestVerificationToken: 'supplied' };

function imageBody(size = 1) {
	const body = new FormData();
	body.set('image', new File([new Uint8Array(size)], 'avatar.png', { type: 'image/png' }));
	return body;
}

test('image processing rejects invalid requests before reading the body', async () => {
	const send = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response());
	const body = imageBody();
	for (const invalid of [{ origin }, { ...headers, origin: 'https://other.test' }]) {
		const request = new Request(origin, { method: 'POST', headers: invalid, body });
		const response = await POST(event(request, {}));
		assert.equal(response.status, 403);
		assert.equal(response.headers.get('cache-control'), 'no-store');
		assert.equal(request.bodyUsed, false);
	}

	const text = new Request(origin, { method: 'POST', headers, body: 'invalid' });
	assert.equal((await POST(event(text, {}))).status, 415);
	assert.equal(text.bodyUsed, false);

	const anonymous = new Request(origin, { method: 'POST', headers, body });
	const response = await POST(event(anonymous, { unrelated: 'ignored' }));
	assert.equal(response.status, 401);
	assert.equal(response.headers.get('cache-control'), 'no-store');
	assert.equal(anonymous.bodyUsed, false);
	assert.equal(send.mock.calls.length, 0);
});

test('image processing does not relay upstream validation details', async () => {
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
		Response.json(
			{ errors: { image: ['private'] } },
			{ status: 400, headers: { 'content-type': 'application/problem+json' } }
		)
	);
	const request = new Request(origin, { method: 'POST', headers, body: imageBody() });
	const response = await POST(event(request));
	assert.equal(response.status, 400);
	assert.equal(response.headers.get('cache-control'), 'no-store');
	assert.equal(await response.text(), '');
});

test('image processing accepts up to 10 MiB, forwards only the image and returns only the token', async () => {
	const send = vi
		.spyOn(globalThis, 'fetch')
		.mockImplementation(async () => Response.json({ imageToken: 'upload', extra: 'private' }));
	const max = 10 * 1024 * 1024;
	const oversized = new Request(origin, { method: 'POST', headers, body: imageBody(max + 1) });
	assert.equal((await POST(event(oversized))).status, 413);
	assert.equal(send.mock.calls.length, 0);

	const body = imageBody(max);
	body.set('extra', 'ignored');
	const request = new Request(origin, { method: 'POST', headers, body });
	const response = await POST(event(request));
	assert.equal(response.headers.get('cache-control'), 'no-store');
	assert.deepEqual(await response.json(), { imageToken: 'upload' });
	const [url, options] = send.mock.calls[0];
	assert.equal(url, 'http://cms.test/api/account/image');
	assert.equal(new Headers(options?.headers).get('RequestVerificationToken'), 'supplied');
	assert.ok(options?.body instanceof FormData);
	assert.deepEqual([...options.body.keys()], ['image']);
	const image = options.body.get('image');
	assert.ok(image instanceof File);
	assert.equal(image.size, max);
	assert.equal(image.type, 'image/png');
});
