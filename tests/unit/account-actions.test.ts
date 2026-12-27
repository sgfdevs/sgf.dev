import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test, type TestContext } from 'node:test';
import { cookieJar } from './account-cookies.ts';

const env = registerHooks({
	resolve(specifier, context, next) {
		if (specifier === '$app/env/private') {
			return {
				shortCircuit: true,
				url: 'data:text/javascript,export const CMS_URL="https://cms.test"'
			};
		}
		return next(specifier, context);
	}
});
const { memberSession, formToken, takeAccountMessage, codeOfConductLink } =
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
	return { request, cookies, url, locals: {} };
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

test('anonymous pages skip sessions; only GET forms fetch a token; member approval is checked afresh', async (t) => {
	const event = post('/enter/');
	const get = { ...event, request: new Request(event.url) };
	let data: object = { requestToken: 'anonymous' };
	const calls = mockCms(t, () => Response.json(data));
	assert.equal(await memberSession(get), null);
	event.cookies.set('.AspNetCore.Antiforgery.AbcdE-_1234', 'csrf');
	event.cookies.set(`${identity}C1`, 'orphan');
	assert.equal(await memberSession(get), null);
	event.cookies.set(identity, '');
	assert.equal(await memberSession(get), null);
	assert.equal(calls.length, 0);
	assert.equal(await formToken(get, null), 'anonymous');
	await assert.rejects(formToken(event, null), { status: 400 });

	event.cookies.set(identity, 'chunks-2');
	const member = { name: 'Example', requestToken: 'approved' };
	data = { ...member, email: 'example@example.test' };
	const session = await memberSession(get);
	assert.deepEqual(session, member);
	assert.equal(await formToken(get, session.requestToken), 'approved');

	data = { name: null, requestToken: null };
	assert.equal(await memberSession(get), null);
	assert.deepEqual(
		calls.map((request) => new URL(request.url).pathname),
		['/api/account/antiforgery', '/api/account/session', '/api/account/session']
	);
});

test('rejects cross-origin, missing and duplicate verification tokens before any CMS request', async (t) => {
	const fetch = t.mock.method(globalThis, 'fetch', async () => Response.error());
	const crossOrigin = post('/enter/');
	crossOrigin.request.headers.set('origin', 'https://other.test');
	await assert.rejects(submitAccount(crossOrigin, 'login'), { status: 403 });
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

test('login sends the submitted token and returns only validation and the attempted username', async (t) => {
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
		errors: { '': ['Unable to log in.'], Password: ['Required'] },
		values: { Username: 'Example' }
	});
	assert.equal(await formToken(event, null), 'submitted');
	assert.equal(calls.length, 1);
	assert.equal(calls[0].headers.get('RequestVerificationToken'), 'submitted');
	assert.deepEqual(await calls[0].json(), { username: 'Example', password: 'private' });
});

test('registration validation retains only the visible non-password fields', async (t) => {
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
	assert.deepEqual(result.data, { kind: 'register', errors, values });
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
	assert.deepEqual(result.data, { kind: 'resetPassword', errors, values: {} });
	assert.deepEqual(await calls[0].json(), {
		password: 'private',
		confirmPassword: 'different',
		memberId: 'example-id',
		token: 'link+code'
	});
});

test('recovery and reset use published redirects and show a static message once, only on the destination', async (t) => {
	const calls = mockCms(t, () => new Response(null, { status: 204 }));
	const recovery = post('/recover/', { ...csrf, Email: 'member@example.test' });
	await assert.rejects(submitAccount(recovery, 'forgottenPassword'), {
		status: 303,
		location: '/recover/'
	});
	assert.equal(calls[0].url, 'https://cms.test/api/account/forgot-password');
	assert.deepEqual(await calls[0].json(), { email: 'member@example.test' });
	assert.equal(takeAccountMessage(recovery, 'login'), undefined);
	assert.equal(takeAccountMessage(recovery, 'forgottenPassword'), 'recovered');
	assert.equal(takeAccountMessage(recovery, 'forgottenPassword'), undefined);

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
	assert.equal(takeAccountMessage(reset, 'login'), 'reset');
	assert.equal(takeAccountMessage(reset, 'login'), undefined);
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
