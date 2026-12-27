import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { cookieJar } from './account-cookies.ts';
import { registerCmsEnv } from './cms-env.ts';

const env = registerCmsEnv('https://cms.test');
const { readAccount, codeOfConductLink } =
	await import('../../src/routes/[...path]/account/account.server.ts');
const { submitAccount, logout } =
	await import('../../src/routes/[...path]/account/actions.server.ts');
env.deregister();

const origin = 'https://site.test';
const identity = '.AspNetCore.Identity.Application';
const csrf = { __RequestVerificationToken: 'submitted' };
const validation = { status: 400, headers: { 'content-type': 'application/problem+json' } };

function post(path: string, fields: Record<string, string> = csrf) {
	const url = new URL(path, origin);
	const request = new Request(url, {
		method: 'POST',
		headers: { origin },
		body: new URLSearchParams(fields)
	});
	const { cookies } = cookieJar();
	const responseHeaders: Record<string, string> = {};
	function setHeaders(headers: Record<string, string>) {
		Object.assign(responseHeaders, headers);
	}
	return { request, cookies, url, setHeaders, responseHeaders };
}

const startItem = { id: crypto.randomUUID(), path: 'club' };
const home = { id: startItem.id, contentType: 'home', route: { startItem, path: '/club/' } };
const settings = {
	id: crypto.randomUUID(),
	contentType: 'siteSettings',
	properties: { siteName: 'Club' },
	route: { startItem, path: null }
};
const pages = [
	{ contentType: 'login', path: '/enter/', queryString: '?from=club' },
	{ contentType: 'register', path: '/join/' },
	{ contentType: 'profile', path: '/me/', queryString: '?from=join' },
	{ contentType: 'forgottenPassword', path: '/recover/' },
	{ contentType: 'resetPassword', path: '/choose/' }
].map(({ contentType, path, queryString }) => ({
	id: crypto.randomUUID(),
	contentType,
	route: { path, startItem, queryString }
}));

function mockCms(t: TestContext, respond: () => Response, published = pages) {
	const accountCalls: Request[] = [];
	t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
		const { pathname, searchParams } = new URL(url);
		if (pathname.startsWith('/api/account/')) {
			accountCalls.push(new Request(url, options));
			return respond();
		}
		const items = searchParams.has('fetch') ? published : [settings, home];
		return Response.json(
			{ items, total: items.length },
			{ headers: { 'cache-control': 'no-store' } }
		);
	});
	return accountCalls;
}

test('anonymous reads only call Umbraco for form tokens', async (t) => {
	const { cookies } = cookieJar();
	const url = new URL('/api/account', origin);
	const calls = mockCms(t, () => Response.json({ requestToken: 'anonymous' }));
	const anonymous = { name: null, requestToken: null, message: undefined };
	assert.deepEqual(await readAccount({ cookies, url }), anonymous);
	cookies.set('.AspNetCore.Antiforgery.AbcdE-_1234', 'csrf');
	cookies.set(`${identity}C1`, 'orphan');
	assert.deepEqual(await readAccount({ cookies, url }), anonymous);
	cookies.set(identity, '');
	assert.deepEqual(await readAccount({ cookies, url }), anonymous);
	assert.equal(calls.length, 0);

	url.search = '?form=register';
	assert.deepEqual(await readAccount({ cookies, url }), {
		...anonymous,
		requestToken: 'anonymous'
	});
	assert.deepEqual(
		calls.map((request) => request.url),
		['https://cms.test/api/account/antiforgery']
	);
});

test('account reads recheck approval, reuse the session token and omit extra member fields', async (t) => {
	const { cookies } = cookieJar();
	cookies.set(identity, 'signed-in');
	const url = new URL('/api/account?form', origin);
	const member = { name: 'Example', requestToken: 'approved' };
	let data: object = { ...member, email: 'example@example.test' };
	const calls = mockCms(t, () => Response.json(data));
	assert.deepEqual(await readAccount({ cookies, url }), { ...member, message: undefined });

	url.search = '';
	data = { name: null, requestToken: null };
	assert.deepEqual(await readAccount({ cookies, url }), { ...data, message: undefined });
	assert.deepEqual(
		calls.map((request) => new URL(request.url).pathname),
		['/api/account/session', '/api/account/session']
	);
});

test('an expired session on a form gets a new anonymous token', async (t) => {
	const { cookies } = cookieJar();
	cookies.set(identity, 'expired');
	const url = new URL('/api/account?form', origin);
	const responses = [{ name: null, requestToken: null }, { requestToken: 'anonymous' }];
	const calls = mockCms(t, () => Response.json(responses.shift()));
	assert.deepEqual(await readAccount({ cookies, url }), {
		name: null,
		requestToken: 'anonymous',
		message: undefined
	});
	assert.deepEqual(
		calls.map((request) => new URL(request.url).pathname),
		['/api/account/session', '/api/account/antiforgery']
	);
});

test('an unavailable session does not become an anonymous form', async (t) => {
	const { cookies } = cookieJar();
	cookies.set(identity, 'signed-in');
	const url = new URL('/api/account?form', origin);
	const calls = mockCms(t, () => Response.json({ name: 'Example' }));
	await assert.rejects(readAccount({ cookies, url }), { status: 503 });
	assert.equal(calls.length, 1);
});

test('only the recovery confirmation skips an anonymous form token, once', async (t) => {
	const { cookies } = cookieJar({ 'sgf-account-message': 'recovered' });
	const url = new URL('/api/account', origin);
	const calls = mockCms(t, () => Response.json({ requestToken: 'anonymous' }));
	assert.equal((await readAccount({ cookies, url })).message, undefined);

	url.search = '?form=forgottenPassword';
	assert.deepEqual(await readAccount({ cookies, url }), {
		name: null,
		requestToken: null,
		message: 'recovered'
	});
	assert.equal(calls.length, 0);

	assert.deepEqual(await readAccount({ cookies, url }), {
		name: null,
		requestToken: 'anonymous',
		message: undefined
	});
	assert.equal(calls.length, 1);
});

test('anonymous login keeps the reset confirmation until a token request succeeds', async (t) => {
	const { cookies } = cookieJar({ 'sgf-account-message': 'reset' });
	const url = new URL('/api/account?form=login', origin);
	let status = 503;
	mockCms(t, () => Response.json({ requestToken: 'anonymous' }, { status }));
	await assert.rejects(readAccount({ cookies, url }), { status: 503 });

	status = 200;
	assert.deepEqual(await readAccount({ cookies, url }), {
		name: null,
		requestToken: 'anonymous',
		message: 'reset'
	});
	assert.equal((await readAccount({ cookies, url })).message, undefined);
});

test('login consumes the reset message once and keeps the session token', async (t) => {
	const { cookies } = cookieJar({ [identity]: 'member', 'sgf-account-message': 'reset' });
	const url = new URL('/api/account?form=forgottenPassword', origin);
	const session = { name: 'Example', requestToken: 'session' };
	mockCms(t, () => Response.json(session));
	assert.equal((await readAccount({ cookies, url })).message, undefined);

	url.search = '?form=login';
	assert.deepEqual(await readAccount({ cookies, url }), { ...session, message: 'reset' });
	assert.equal((await readAccount({ cookies, url })).message, undefined);
});

test('account reads do not echo arbitrary message cookies or query values', async (t) => {
	const { cookies } = cookieJar({ 'sgf-account-message': 'secret' });
	const url = new URL('/api/account?form=login&memberId=one&token=secret', origin);
	mockCms(t, () => Response.json({ requestToken: 'anonymous' }));
	assert.deepEqual(await readAccount({ cookies, url }), {
		name: null,
		requestToken: 'anonymous',
		message: undefined
	});
});

test('rejects cross-origin, missing and duplicate verification tokens before any CMS request', async (t) => {
	const fetch = t.mock.method(globalThis, 'fetch', async () => Response.error());
	const crossOrigin = post('/enter/');
	crossOrigin.request.headers.set('origin', 'https://other.test');
	await assert.rejects(submitAccount(crossOrigin, 'login'), { status: 403 });
	assert.equal(crossOrigin.responseHeaders['cache-control'], 'private, no-store');
	const noOrigin = post('/enter/');
	noOrigin.request.headers.delete('origin');
	await assert.rejects(submitAccount(noOrigin, 'login'), { status: 403 });
	await assert.rejects(submitAccount(post('/enter/', {}), 'login'), { status: 400 });
	const duplicate = post('/enter/');
	duplicate.request = new Request(duplicate.url, {
		method: 'POST',
		headers: { origin },
		body: new URLSearchParams('__RequestVerificationToken=a&__RequestVerificationToken=b')
	});
	await assert.rejects(submitAccount(duplicate, 'login'), { status: 400 });
	assert.equal(fetch.mock.callCount(), 0);
});

test('actions require their own published path and registration requires a profile destination', async (t) => {
	const withoutProfile = pages.filter((page) => page.contentType !== 'profile');
	const calls = mockCms(t, () => new Response(null, { status: 204 }), withoutProfile);
	await assert.rejects(submitAccount(post('/join/'), 'login'), { status: 404 });
	await assert.rejects(submitAccount(post('/join/'), 'register'), { status: 503 });
	assert.equal(calls.length, 0);
});

test('login sends the submitted token and returns only validation errors', async (t) => {
	const event = post('/enter/', {
		...csrf,
		Username: 'Example',
		Password: 'private',
		Email: 'ignored'
	});
	const errors = { '': ['Unable to log in.'], password: ['Required'], Token: ['ignored'] };
	const calls = mockCms(t, () => Response.json({ errors, detail: 'ignored' }, validation));
	const result = await submitAccount(event, 'login');
	assert.equal(result.status, 400);
	assert.deepEqual(result.data, {
		kind: 'login',
		errors: { '': ['Unable to log in.'], Password: ['Required'] }
	});
	assert.equal(calls.length, 1);
	assert.equal(calls[0].headers.get('RequestVerificationToken'), 'submitted');
	assert.deepEqual(await calls[0].json(), { username: 'Example', password: 'private' });
});

test('registration validation never returns submitted fields', async (t) => {
	const values = {
		FirstName: 'Example',
		LastName: 'Member',
		Email: 'member@example.test',
		Username: 'Member',
		ChallengeQuestion: 'sgf'
	};
	const event = post('/join/', { ...csrf, ...values, Password: 'private', Token: 'ignored' });
	const errors = { Username: ['Already taken'] };
	mockCms(t, () => Response.json({ errors }, validation));

	const result = await submitAccount(event, 'register');
	assert.deepEqual(result.data, { kind: 'register', errors });
});

test('reset validation never returns either password, the member ID or either token', async (t) => {
	const event = post('/choose/', {
		...csrf,
		Password: 'private',
		ConfirmPassword: 'different',
		Token: 'link+code',
		MemberId: 'example-id'
	});
	const errors = { ConfirmPassword: ['Passwords do not match.'] };
	const calls = mockCms(t, () => Response.json({ errors }, validation));
	const result = await submitAccount(event, 'resetPassword');
	assert.equal(event.responseHeaders['cache-control'], 'private, no-store');
	assert.deepEqual(result.data, { kind: 'resetPassword', errors });
	assert.deepEqual(await calls[0].json(), {
		password: 'private',
		confirmPassword: 'different',
		memberId: 'example-id',
		token: 'link+code'
	});
});

test('recovery and reset set static confirmations and redirect to published pages', async (t) => {
	const calls = mockCms(t, () => new Response(null, { status: 204 }));
	const recovery = post('/recover/', { ...csrf, Email: 'member@example.test' });
	await assert.rejects(submitAccount(recovery, 'forgottenPassword'), {
		status: 303,
		location: '/recover/'
	});
	assert.equal(calls[0].url, 'https://cms.test/api/account/forgot-password');
	assert.deepEqual(await calls[0].json(), { email: 'member@example.test' });
	assert.equal(recovery.cookies.get('sgf-account-message'), 'recovered');

	const reset = post('/choose/', {
		...csrf,
		MemberId: 'example-id',
		Token: 'link+code/=',
		Password: 'Example1!',
		ConfirmPassword: 'Example1!'
	});
	await assert.rejects(submitAccount(reset, 'resetPassword'), {
		status: 303,
		location: '/enter/?from=club'
	});
	assert.equal(calls.length, 2);
	assert.equal(calls[1].url, 'https://cms.test/api/account/reset-password');
	assert.deepEqual(await calls[1].json(), {
		memberId: 'example-id',
		token: 'link+code/=',
		password: 'Example1!',
		confirmPassword: 'Example1!'
	});
	assert.equal(reset.cookies.get('sgf-account-message'), 'reset');
	assert.equal(reset.responseHeaders['cache-control'], 'private, no-store');
});

test('login and registration do not redirect on a 204 with a missing or incomplete replacement', async (t) => {
	const headers = new Headers();
	const calls = mockCms(t, () => new Response(null, { status: 204, headers }));
	const login = post('/enter/');
	login.cookies.set(identity, 'prior');
	await assert.rejects(submitAccount(login, 'login'), { status: 503 });
	assert.equal(login.cookies.get(identity), 'prior');

	const registration = post('/join/');
	registration.cookies.set(identity, 'chunks-2');
	registration.cookies.set(`${identity}C1`, 'old-first');
	registration.cookies.set(`${identity}C2`, 'old-second');
	headers.append('set-cookie', `${identity}=chunks-2`);
	headers.append('set-cookie', `${identity}C1=new-first`);
	await assert.rejects(submitAccount(registration, 'register'), { status: 503 });
	assert.equal(registration.cookies.get(`${identity}C1`), 'old-first');
	assert.deepEqual(
		calls.map((request) => new URL(request.url).pathname),
		['/api/account/login', '/api/account/register']
	);
});

test('login and registration redirect to published destinations after setting the identity', async (t) => {
	const headers = { 'set-cookie': `${identity}=signed-in; Path=/; HttpOnly; SameSite=Lax` };
	mockCms(t, () => new Response(null, { status: 204, headers }));
	const login = post('/enter/');
	await assert.rejects(submitAccount(login, 'login'), { status: 303, location: '/club/' });
	assert.equal(login.cookies.get(identity), 'signed-in');

	const registration = post('/join/');
	await assert.rejects(submitAccount(registration, 'register'), {
		status: 303,
		location: '/me/?from=join'
	});
	assert.equal(registration.cookies.get(identity), 'signed-in');
});

test('site-wide logout clears the identity and redirects home only after CMS success', async (t) => {
	let status = 401;
	mockCms(t, () => new Response(null, { status }));
	const denied = post('/events/');
	denied.cookies.set(identity, 'prior');
	await assert.rejects(logout(denied), { status });
	assert.equal(denied.cookies.get(identity), 'prior');

	status = 204;
	const event = post('/events/');
	event.cookies.set(identity, 'chunks-1');
	event.cookies.set(`${identity}C1`, 'prior');
	await assert.rejects(logout(event), { status: 303, location: '/club/' });
	assert.equal(event.cookies.get(identity), undefined);
	assert.equal(event.cookies.get(`${identity}C1`), undefined);
});

test('login preserves a CMS rate limit response', async (t) => {
	mockCms(t, () => new Response(null, { status: 429 }));
	await assert.rejects(submitAccount(post('/enter/'), 'login'), { status: 429 });
});

test('the conduct link uses the picked page or stays absent', () => {
	const route = { startItem, path: '/policies/', queryString: '?section=community' };
	assert.equal(codeOfConductLink(route), '/policies/?section=community');
	assert.equal(codeOfConductLink(undefined), undefined);
	assert.equal(codeOfConductLink({ ...route, path: '//other.test' }), undefined);
});
