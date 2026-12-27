import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { getDefaultAPI } from '#lib/server/api/generated/members.ts';
import { cookieJar } from './account-cookies.ts';
import { accountFetch } from '#lib/server/api/account.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.test' }));

const member = '.AspNetCore.Identity.Application';
const anti = '.AspNetCore.Antiforgery.AbcdE-_1234';
const unrelated = [
	'UMB_UCONTEXT',
	'_ga',
	`${member}C0`,
	`${member}C1x`,
	`${anti}x`,
	anti.slice(0, -1)
];

const secureCookie = {
	path: '/',
	httpOnly: true,
	secure: true,
	sameSite: 'lax',
	expires: undefined,
	maxAge: undefined
};
const localCookie = { ...secureCookie, secure: false };
const deletion = { ...secureCookie, value: '', maxAge: 0 };

function browser(initial: Record<string, string> = {}, origin = 'https://site.test') {
	const { cookies, issued } = cookieJar(initial);
	const request = accountFetch({ cookies, url: new URL(origin) });
	return { cookies, issued, request };
}

test('rejects other generated APIs, absolute URLs and path escapes before sending cookies', async () => {
	const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}));
	const { request } = browser({ [member]: 'session' });
	await assert.rejects(getDefaultAPI(request).getApiDirectoryFeatured(), /account API path/);
	for (const path of [
		'https://cms.test/api/account/session',
		'//other.test/api/account/session',
		'/api/accounting/session',
		'/api/account/../directory',
		'/api/account/%2e%2e/directory',
		'/api/account/..\\directory'
	]) {
		await assert.rejects(request(path), /account API path/, path);
	}
	assert.equal(fetch.mock.calls.length, 0);
});

test('POST forwards only account cookies and the supplied form token to the private origin', async () => {
	const headers = { 'set-cookie': `${member}=replacement; HttpOnly; SameSite=Lax` };
	const fetch = vi
		.spyOn(globalThis, 'fetch')
		.mockImplementation(async () => new Response(null, { status: 204, headers }));
	const { request } = browser({
		[member]: 'chunks-2',
		[`${member}C1`]: 'first',
		[`${member}C2`]: 'second',
		[anti]: 'value; UMB_UCONTEXT=other',
		...Object.fromEntries(unrelated.map((name) => [name, 'ignored']))
	});
	const response = await request('/api/account/login', {
		method: 'POST',
		body: '{}',
		cache: 'force-cache',
		redirect: 'follow',
		headers: {
			'content-type': 'application/json',
			RequestVerificationToken: 'submitted',
			Authorization: 'ignored',
			Cookie: 'other=ignored'
		}
	});
	assert.equal(response.status, 204);
	assert.equal(response.body, null);
	assert.equal(fetch.mock.calls.length, 1);
	const [url, options] = fetch.mock.calls[0];
	assert.equal(url, 'https://cms.test/api/account/login');
	assert.equal(options?.method, 'POST');
	assert.equal(options.body, '{}');
	assert.equal(options.cache, 'no-store');
	assert.equal(options.redirect, 'manual');
	assert.ok(options.signal instanceof AbortSignal);
	assert.deepEqual(Object.fromEntries(new Headers(options.headers)), {
		'content-type': 'application/json',
		requestverificationtoken: 'submitted',
		cookie: `${member}=chunks-2; ${member}C1=first; ${member}C2=second; ${anti}=value%3B%20UMB_UCONTEXT%3Dother`
	});
});

test('sign-in requires a complete live identity from the response before writing any cookies', async () => {
	const prior = {
		[member]: 'chunks-2',
		[`${member}C1`]: 'old-first',
		[`${member}C2`]: 'old-second'
	};
	const chunked = `${member}=chunks-2`;
	const first = `${member}C1=first`;
	const cases = {
		missing: [],
		'orphan chunks': [first, `${member}C2=second`],
		empty: [`${member}=`],
		expired: [`${member}=old; Expires=Thu, 01 Jan 1970 00:00:00 GMT`],
		deleted: [`${member}=old; Max-Age=0`],
		'invalid count': [`${member}=chunks-0`],
		'missing second chunk': [`${anti}=new`, chunked, first],
		'missing first chunk': [chunked, `${member}C2=second`, `${member}C3=extra`],
		'empty chunk': [chunked, first, `${member}C2=`],
		'expired chunk': [chunked, first, `${member}C2=second; Max-Age=-1`],
		'deleted after issue': [`${member}=new`, `${member}=; Max-Age=0`]
	};
	const fetch = vi.spyOn(globalThis, 'fetch');
	for (const [reason, lines] of Object.entries(cases)) {
		const headers = new Headers();
		for (const line of lines) {
			headers.append('set-cookie', line);
		}
		fetch.mockImplementation(async () => new Response(null, { status: 204, headers }));
		const { request, issued, cookies } = browser(prior);
		await assert.rejects(
			request('/api/account/login', { method: 'POST' }),
			{ message: 'Account request failed' },
			reason
		);
		assert.deepEqual(issued, {}, reason);
		assert.equal(cookies.get(`${member}C2`), 'old-second', reason);
	}
});

test('registration accepts all declared chunks in any order and honors Max-Age over Expires', async () => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}C2=second`);
	headers.append(
		'set-cookie',
		`${member}=chunks-2; Max-Age=300; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
	);
	headers.append('set-cookie', `${member}C1=first`);
	vi.spyOn(globalThis, 'fetch').mockImplementation(
		async () => new Response(null, { status: 204, headers })
	);
	const { request, cookies } = browser({ [member]: 'old' });
	const response = await request('/api/account/register', { method: 'POST' });
	assert.equal(response.status, 204);
	assert.equal(cookies.get(member), 'chunks-2');
	assert.equal(cookies.get(`${member}C1`), 'first');
	assert.equal(cookies.get(`${member}C2`), 'second');
});

test('logout clears incoming identity chunks even without Set-Cookie and leaves other cookies alone', async () => {
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 204 }));
	const { request, issued, cookies } = browser({
		[member]: 'chunks-1',
		[`${member}C1`]: 'first',
		[`${member}C3`]: 'orphan',
		[`${member}C0`]: 'unrelated',
		[anti]: 'token'
	});
	await request('/api/account/logout', { method: 'POST' });
	assert.equal(cookies.get(member), undefined);
	assert.deepEqual(issued, {
		[member]: deletion,
		[`${member}C1`]: deletion,
		[`${member}C3`]: deletion
	});
});

test('logout preserves Secure deletions and relays antiforgery without renewing the identity', async () => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}=; Max-Age=0; Secure`);
	headers.append('set-cookie', `${member}C1=renewed; Secure`);
	headers.append('set-cookie', `${anti}=new; SameSite=Strict`);
	vi.spyOn(globalThis, 'fetch').mockImplementation(
		async () => new Response(null, { status: 204, headers })
	);
	const { request, issued } = browser({ [member]: 'old' }, 'http://localhost');
	await request('/api/account/logout', { method: 'POST' });
	assert.deepEqual(issued, {
		[member]: deletion,
		[`${member}C1`]: deletion,
		[anti]: { ...localCookie, value: 'new', sameSite: 'strict' }
	});
});

test('sliding refresh stays host-only and affects only the originating request', async () => {
	const expires = 'Sun, 01 Jan 2040 00:00:00 GMT';
	const headers = new Headers();
	headers.append(
		'set-cookie',
		`${member}=renewed; Domain=cms.test; Path=/api; Expires=${expires}; SameSite=Lax`
	);
	headers.append('set-cookie', `${anti}=updated; SameSite=Strict`);
	for (const name of unrelated) {
		headers.append('set-cookie', `${name}=ignored; Max-Age=0`);
	}
	const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}));
	fetch.mockImplementationOnce(async () => Response.json({ name: 'Example' }, { headers }));
	const first = browser({ [member]: 'old' });
	const second = browser();
	const response = await first.request('/api/account/session');
	assert.deepEqual(await response.json(), { name: 'Example' });
	assert.deepEqual(response.headers.getSetCookie(), []);
	assert.deepEqual(first.issued, {
		[member]: { ...secureCookie, value: 'renewed', expires: new Date(expires) },
		[anti]: { ...secureCookie, value: 'updated', sameSite: 'strict' }
	});
	await Promise.all([
		first.request('/api/account/session'),
		second.request('/api/account/session')
	]);
	const sent = fetch.mock.calls.map(([, init]) => new Headers(init?.headers).get('cookie'));
	assert.deepEqual(sent, [`${member}=old`, `${member}=renewed; ${anti}=updated`, null]);
});

test('local HTTP preserves Secure per cookie and allows nonsecure cookies', async () => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}=chunks-2; Secure`);
	headers.append('set-cookie', `${member}C1=first; Secure`);
	headers.append('set-cookie', `${member}C2=second`);
	headers.append('set-cookie', `${anti}=token; SameSite=Strict`);
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}, { headers }));

	for (const origin of ['http://localhost', 'http://127.0.0.1:3000', 'http://[::1]:3000']) {
		const { issued, request } = browser({}, origin);
		await request('/api/account/session');
		assert.deepEqual(
			issued,
			{
				[member]: { ...secureCookie, value: 'chunks-2' },
				[`${member}C1`]: { ...secureCookie, value: 'first' },
				[`${member}C2`]: { ...localCookie, value: 'second' },
				[anti]: { ...localCookie, value: 'token', sameSite: 'strict' }
			},
			origin
		);
	}
});

test('account cookies default to Secure outside local HTTP', async () => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}=chunks-1`);
	headers.append('set-cookie', `${member}C1=first`);
	headers.append('set-cookie', `${anti}=token; SameSite=Strict`);
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}, { headers }));

	for (const origin of [
		'http://site.test',
		'http://localhost.test',
		'http://127.0.0.2',
		'https://localhost'
	]) {
		const { issued, request } = browser({}, origin);
		await request('/api/account/session');
		assert.deepEqual(
			issued,
			{
				[member]: { ...secureCookie, value: 'chunks-1' },
				[`${member}C1`]: { ...secureCookie, value: 'first' },
				[anti]: { ...secureCookie, value: 'token', sameSite: 'strict' }
			},
			origin
		);
	}
});

test('a validation failure can expire local chunks and preserve a Secure antiforgery cookie', async () => {
	const { issued, request, cookies } = browser({ [member]: 'chunks-2' }, 'http://localhost');
	const headers = new Headers({ 'content-type': 'Application/Problem+Json; charset=utf-8' });
	headers.append('set-cookie', `${member}=; Expires=Thu, 01 Jan 1970 00:00:00 GMT`);
	headers.append('set-cookie', `${member}C1=; Max-Age=0`);
	headers.append('set-cookie', `${member}C2=; Max-Age=-1`);
	headers.append('set-cookie', `${anti}=new; Max-Age=300; Secure; SameSite=Strict`);
	const errors = { errors: { Username: ['Required'] } };
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
		Response.json(errors, { status: 400, headers })
	);
	const response = await request('/api/account/login', { method: 'POST' });
	assert.equal(response.status, 400);
	assert.deepEqual(await response.json(), errors);
	assert.equal(cookies.get(member), undefined);
	const localDeletion = { ...deletion, secure: false };
	assert.deepEqual(issued, {
		[member]: { ...localDeletion, expires: new Date(0) },
		[`${member}C1`]: localDeletion,
		[`${member}C2`]: localDeletion,
		[anti]: { ...secureCookie, value: 'new', maxAge: 300, sameSite: 'strict' }
	});
});

test('discards redirects, HTML and other non-validation error bodies', async () => {
	const { request } = browser();
	const fetch = vi.spyOn(globalThis, 'fetch');
	for (const [status, type] of [
		[302, 'text/html'],
		[400, 'text/html'],
		[400, 'application/json'],
		[400, 'application/problem+json-extra'],
		[500, 'application/problem+json']
	] as const) {
		const headers = { 'content-type': type, location: 'https://other.test' };
		fetch.mockImplementation(async () => new Response('private', { status, headers }));
		const response = await request('/api/account/session');
		assert.equal(response.status, status);
		assert.equal(response.body, null, type);
		assert.equal(response.headers.has('location'), false);
	}
});

test('empty or invalid 200 responses fail without echoing the response', async () => {
	const { request } = browser();
	const fetch = vi.spyOn(globalThis, 'fetch');
	for (const [type, body] of [
		['application/json', null],
		['application/json', 'private'],
		['text/html', 'private']
	] as const) {
		fetch.mockImplementation(async () => new Response(body, { headers: { 'content-type': type } }));
		await assert.rejects(request('/api/account/session'), { message: 'Account request failed' });
	}
});
