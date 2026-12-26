import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { Cookies } from '@sveltejs/kit';
import { parseSetCookie, stringifySetCookie } from 'cookie';
import { getDefaultAPI } from '#lib/server/api/generated/members.ts';

const modules = registerHooks({
	resolve(specifier, context, next) {
		if (specifier === '$app/env/private') {
			return {
				shortCircuit: true,
				url: 'data:text/javascript,export const CMS_URL="https://cms.test"'
			};
		}
		if (specifier === './generated/members.ts') {
			return {
				shortCircuit: true,
				url: 'data:text/javascript,export const getDefaultAPI = request => request'
			};
		}
		return next(specifier, context);
	}
});
const { accountClient, hasMemberCookie } = await import('#lib/server/api/account.ts');
modules.deregister();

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

function browser(initial: Record<string, string> = {}, origin = 'https://site.test') {
	const values = new Map(Object.entries(initial));
	const issued: string[] = [];
	const cookies: Cookies = {
		get: (name) => values.get(name),
		getAll: () => Array.from(values, ([name, value]) => ({ name, value })),
		parse: parseSetCookie,
		serialize: (name, value, options) => stringifySetCookie({ name, value, ...options }),
		set(name, value, options) {
			issued.push(cookies.serialize(name, value, options));
			if (options?.maxAge === 0) {
				values.delete(name);
			} else {
				values.set(name, value);
			}
		},
		delete(name, options) {
			cookies.set(name, '', { ...options, maxAge: 0 });
		}
	};
	const request = accountClient({ cookies, url: new URL(origin) }) as unknown as typeof fetch;
	return { cookies, issued, request };
}

test('only a nonempty base identity cookie warrants a member lookup', () => {
	const guest = browser({ [anti]: 'csrf', [`${member}C1`]: 'orphan' });
	assert.equal(hasMemberCookie(guest.cookies), false);
	assert.equal(hasMemberCookie(browser({ [member]: '' }).cookies), false);
	assert.equal(hasMemberCookie(browser({ [member]: 'chunks-2' }).cookies), true);
});

test('rejects other generated APIs, absolute URLs and path escapes before sending cookies', async (t) => {
	const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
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
	assert.equal(fetch.mock.callCount(), 0);
});

test('POST forwards only account cookies and the supplied form token to the private origin', async (t) => {
	const headers = { 'set-cookie': `${member}=replacement; HttpOnly; SameSite=Lax` };
	const fetch = t.mock.method(
		globalThis,
		'fetch',
		async () => new Response(null, { status: 204, headers })
	);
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
	assert.equal(fetch.mock.callCount(), 1);
	const [url, options] = fetch.mock.calls[0].arguments;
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

test('sign-in requires a complete live identity from the response before writing any cookies', async (t) => {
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
	const fetch = t.mock.method(globalThis, 'fetch');
	for (const [reason, lines] of Object.entries(cases)) {
		const headers = new Headers();
		for (const line of lines) {
			headers.append('set-cookie', line);
		}
		fetch.mock.mockImplementation(async () => new Response(null, { status: 204, headers }));
		const { request, issued, cookies } = browser(prior);
		await assert.rejects(
			request('/api/account/login', { method: 'POST' }),
			{ message: 'Account request failed' },
			reason
		);
		assert.deepEqual(issued, [], reason);
		assert.equal(cookies.get(`${member}C2`), 'old-second', reason);
	}
});

test('registration accepts all declared chunks in any order and honors Max-Age over Expires', async (t) => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}C2=second`);
	headers.append(
		'set-cookie',
		`${member}=chunks-2; Max-Age=300; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
	);
	headers.append('set-cookie', `${member}C1=first`);
	t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204, headers }));
	const { request, cookies } = browser({ [member]: 'old' });
	const response = await request('/api/account/register', { method: 'POST' });
	assert.equal(response.status, 204);
	assert.equal(cookies.get(member), 'chunks-2');
	assert.equal(cookies.get(`${member}C1`), 'first');
	assert.equal(cookies.get(`${member}C2`), 'second');
});

test('logout clears incoming identity chunks even without Set-Cookie and leaves other cookies alone', async (t) => {
	t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
	const { request, issued, cookies } = browser({
		[member]: 'chunks-1',
		[`${member}C1`]: 'first',
		[`${member}C3`]: 'orphan',
		[`${member}C0`]: 'unrelated',
		[anti]: 'token'
	});
	await request('/api/account/logout', { method: 'POST' });
	assert.equal(hasMemberCookie(cookies), false);
	assert.deepEqual(issued, [
		`${member}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`,
		`${member}C1=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`,
		`${member}C3=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`
	]);
});

test('logout preserves Secure deletions and relays antiforgery without renewing the identity', async (t) => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}=; Max-Age=0; Secure`);
	headers.append('set-cookie', `${member}C1=renewed; Secure`);
	headers.append('set-cookie', `${anti}=new; SameSite=Strict`);
	t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204, headers }));
	const { request, issued } = browser({ [member]: 'old' }, 'http://localhost');
	await request('/api/account/logout', { method: 'POST' });
	assert.deepEqual(issued, [
		`${member}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`,
		`${member}C1=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`,
		`${anti}=new; Path=/; HttpOnly; SameSite=Strict`
	]);
});

test('sliding refresh stays host-only and affects only the originating request', async (t) => {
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
	const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
	fetch.mock.mockImplementationOnce(async () => Response.json({ name: 'Example' }, { headers }));
	const first = browser({ [member]: 'old' });
	const second = browser();
	const response = await first.request('/api/account/session');
	assert.deepEqual(await response.json(), { name: 'Example' });
	assert.deepEqual(response.headers.getSetCookie(), []);
	assert.deepEqual(first.issued, [
		`${member}=renewed; Path=/; Expires=${expires}; HttpOnly; Secure; SameSite=Lax`,
		`${anti}=updated; Path=/; HttpOnly; Secure; SameSite=Strict`
	]);
	await Promise.all([
		first.request('/api/account/session'),
		second.request('/api/account/session')
	]);
	const sent = fetch.mock.calls.map(({ arguments: [, init] }) =>
		new Headers(init?.headers).get('cookie')
	);
	assert.deepEqual(sent, [`${member}=old`, `${member}=renewed; ${anti}=updated`, null]);
});

test('local HTTP preserves Secure per cookie and allows nonsecure cookies', async (t) => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}=chunks-2; Secure`);
	headers.append('set-cookie', `${member}C1=first; Secure`);
	headers.append('set-cookie', `${member}C2=second`);
	headers.append('set-cookie', `${anti}=token; SameSite=Strict`);
	t.mock.method(globalThis, 'fetch', async () => Response.json({}, { headers }));

	for (const origin of ['http://localhost', 'http://127.0.0.1:3000', 'http://[::1]:3000']) {
		const { issued, request } = browser({}, origin);
		await request('/api/account/session');
		assert.deepEqual(
			issued,
			[
				`${member}=chunks-2; Path=/; HttpOnly; Secure; SameSite=Lax`,
				`${member}C1=first; Path=/; HttpOnly; Secure; SameSite=Lax`,
				`${member}C2=second; Path=/; HttpOnly; SameSite=Lax`,
				`${anti}=token; Path=/; HttpOnly; SameSite=Strict`
			],
			origin
		);
	}
});

test('account cookies default to Secure outside local HTTP', async (t) => {
	const headers = new Headers();
	headers.append('set-cookie', `${member}=chunks-1`);
	headers.append('set-cookie', `${member}C1=first`);
	headers.append('set-cookie', `${anti}=token; SameSite=Strict`);
	t.mock.method(globalThis, 'fetch', async () => Response.json({}, { headers }));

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
			[
				`${member}=chunks-1; Path=/; HttpOnly; Secure; SameSite=Lax`,
				`${member}C1=first; Path=/; HttpOnly; Secure; SameSite=Lax`,
				`${anti}=token; Path=/; HttpOnly; Secure; SameSite=Strict`
			],
			origin
		);
	}
});

test('a validation failure can expire local chunks and preserve a Secure antiforgery cookie', async (t) => {
	const { issued, request, cookies } = browser({ [member]: 'chunks-2' }, 'http://localhost');
	const headers = new Headers({ 'content-type': 'Application/Problem+Json; charset=utf-8' });
	headers.append('set-cookie', `${member}=; Expires=Thu, 01 Jan 1970 00:00:00 GMT`);
	headers.append('set-cookie', `${member}C1=; Max-Age=0`);
	headers.append('set-cookie', `${member}C2=; Max-Age=-1`);
	headers.append('set-cookie', `${anti}=new; Max-Age=300; Secure; SameSite=Strict`);
	const errors = { errors: { Username: ['Required'] } };
	t.mock.method(globalThis, 'fetch', async () => Response.json(errors, { status: 400, headers }));
	const response = await request('/api/account/login', { method: 'POST' });
	assert.equal(response.status, 400);
	assert.deepEqual(await response.json(), errors);
	assert.equal(hasMemberCookie(cookies), false);
	assert.deepEqual(issued, [
		`${member}=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax`,
		`${member}C1=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax`,
		`${member}C2=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax`,
		`${anti}=new; Max-Age=300; Path=/; HttpOnly; Secure; SameSite=Strict`
	]);
});

test('discards redirects, HTML and other non-validation error bodies', async (t) => {
	const { request } = browser();
	const fetch = t.mock.method(globalThis, 'fetch');
	for (const [status, type] of [
		[302, 'text/html'],
		[400, 'text/html'],
		[400, 'application/json'],
		[400, 'application/problem+json-extra'],
		[500, 'application/problem+json']
	] as const) {
		const headers = { 'content-type': type, location: 'https://other.test' };
		fetch.mock.mockImplementation(async () => new Response('private', { status, headers }));
		const response = await request('/api/account/session');
		assert.equal(response.status, status);
		assert.equal(response.body, null, type);
		assert.equal(response.headers.has('location'), false);
	}
});

test('unexpected success content and invalid JSON fail without echoing the response', async (t) => {
	const { request } = browser();
	const fetch = t.mock.method(globalThis, 'fetch');
	for (const type of ['text/html', 'application/json']) {
		fetch.mock.mockImplementation(
			async () => new Response('private', { headers: { 'content-type': type } })
		);
		await assert.rejects(request('/api/account/session'), { message: 'Account request failed' });
	}
});
