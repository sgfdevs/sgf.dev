import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { cookieJar } from './account-cookies.ts';
import {
	readAccount,
	codeOfConductLink
} from '../../src/routes/[...path]/account/account.server.ts';
import { submitAccount, logout } from '../../src/routes/[...path]/account/actions.server.ts';
import { saveProfile } from '../../src/routes/[...path]/account/profile.server.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.test' }));

const origin = 'https://site.test';
const identity = '.AspNetCore.Identity.Application';
const csrf = { __RequestVerificationToken: 'submitted' };
const validation = { status: 400, headers: { 'content-type': 'application/problem+json' } };

function post(path: string, fields: Record<string, string> | URLSearchParams = csrf) {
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
const contentMetadata = {
	createDate: '2026-01-02T00:00:00',
	updateDate: '2026-01-02T00:00:00',
	cultures: null
};
const home = {
	...contentMetadata,
	id: startItem.id,
	contentType: 'home',
	properties: {},
	route: { startItem, path: '/club/' }
};
const settings = {
	...contentMetadata,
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
	...contentMetadata,
	id: crypto.randomUUID(),
	contentType,
	properties: {},
	route: { path, startItem, queryString }
}));

function mockCms(respond: (pathname: string) => Response, published = pages) {
	const accountCalls: Request[] = [];
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, options) => {
		const request = new Request(input, options);
		const { pathname, searchParams } = new URL(request.url);
		if (pathname.startsWith('/api/account/')) {
			accountCalls.push(request);
			return respond(pathname);
		}
		const items = searchParams.has('fetch') ? published : [settings, home];
		return Response.json(
			{ items, total: items.length },
			{ headers: { 'cache-control': 'no-store' } }
		);
	});
	return accountCalls;
}

test('anonymous reads only call Umbraco for form tokens', async () => {
	const { cookies } = cookieJar();
	const url = new URL('/api/account', origin);
	const calls = mockCms(() => Response.json({ requestToken: 'anonymous' }));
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

test('account reads recheck approval, reuse the session token and omit extra member fields', async () => {
	const { cookies } = cookieJar();
	cookies.set(identity, 'signed-in');
	const url = new URL('/api/account?form', origin);
	const member = { name: 'Example', requestToken: 'approved' };
	let data: object = { ...member, email: 'example@example.test' };
	const calls = mockCms(() => Response.json(data));
	assert.deepEqual(await readAccount({ cookies, url }), { ...member, message: undefined });

	url.search = '';
	data = { name: null, requestToken: null };
	assert.deepEqual(await readAccount({ cookies, url }), { ...data, message: undefined });
	assert.deepEqual(
		calls.map((request) => new URL(request.url).pathname),
		['/api/account/session', '/api/account/session']
	);
});

test('an expired session on a form gets a new anonymous token', async () => {
	const { cookies } = cookieJar();
	cookies.set(identity, 'expired');
	const url = new URL('/api/account?form', origin);
	const responses = [{ name: null, requestToken: null }, { requestToken: 'anonymous' }];
	const calls = mockCms(() => Response.json(responses.shift()));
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

test('an unavailable session does not become an anonymous form', async () => {
	const { cookies } = cookieJar();
	cookies.set(identity, 'signed-in');
	const url = new URL('/api/account?form', origin);
	const calls = mockCms(() => Response.json({ name: 'Example' }));
	await assert.rejects(readAccount({ cookies, url }), { status: 503 });
	assert.equal(calls.length, 1);
});

test('only the recovery confirmation skips an anonymous form token, once', async () => {
	const { cookies } = cookieJar({ 'sgf-account-message': 'recovered' });
	const url = new URL('/api/account', origin);
	const calls = mockCms(() => Response.json({ requestToken: 'anonymous' }));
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

test('anonymous login keeps the reset confirmation until a token request succeeds', async () => {
	const { cookies } = cookieJar({ 'sgf-account-message': 'reset' });
	const url = new URL('/api/account?form=login', origin);
	let status = 503;
	mockCms(() => Response.json({ requestToken: 'anonymous' }, { status }));
	await assert.rejects(readAccount({ cookies, url }), { status: 503 });

	status = 200;
	assert.deepEqual(await readAccount({ cookies, url }), {
		name: null,
		requestToken: 'anonymous',
		message: 'reset'
	});
	assert.equal((await readAccount({ cookies, url })).message, undefined);
});

test('login consumes the reset message once and keeps the session token', async () => {
	const { cookies } = cookieJar({ [identity]: 'member', 'sgf-account-message': 'reset' });
	const url = new URL('/api/account?form=forgottenPassword', origin);
	const session = { name: 'Example', requestToken: 'session' };
	mockCms(() => Response.json(session));
	assert.equal((await readAccount({ cookies, url })).message, undefined);

	url.search = '?form=login';
	assert.deepEqual(await readAccount({ cookies, url }), { ...session, message: 'reset' });
	assert.equal((await readAccount({ cookies, url })).message, undefined);
});

test('account reads do not echo arbitrary message cookies or query values', async () => {
	const { cookies } = cookieJar({ 'sgf-account-message': 'secret' });
	const url = new URL('/api/account?form=login&memberId=one&token=secret', origin);
	mockCms(() => Response.json({ requestToken: 'anonymous' }));
	assert.deepEqual(await readAccount({ cookies, url }), {
		name: null,
		requestToken: 'anonymous',
		message: undefined
	});
});

test('rejects cross-origin, missing and duplicate verification tokens before any CMS request', async () => {
	const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.error());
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
	assert.equal(fetch.mock.calls.length, 0);
});

test('actions require their own published path and registration requires a profile destination', async () => {
	const withoutProfile = pages.filter((page) => page.contentType !== 'profile');
	const calls = mockCms(() => new Response(null, { status: 204 }), withoutProfile);
	await assert.rejects(submitAccount(post('/join/'), 'login'), { status: 404 });
	await assert.rejects(submitAccount(post('/join/'), 'register'), { status: 503 });
	assert.equal(calls.length, 0);
});

test('login sends the submitted token and returns only validation errors', async () => {
	const event = post('/enter/', {
		...csrf,
		Username: 'Example',
		Password: 'private',
		Email: 'ignored'
	});
	const errors = { '': ['Unable to log in.'], password: ['Required'], Token: ['ignored'] };
	const calls = mockCms(() => Response.json({ errors, detail: 'ignored' }, validation));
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

test('registration validation never returns submitted fields', async () => {
	const values = {
		FirstName: 'Example',
		LastName: 'Member',
		Email: 'member@example.test',
		Username: 'Member',
		ChallengeQuestion: 'sgf'
	};
	const event = post('/join/', { ...csrf, ...values, Password: 'private', Token: 'ignored' });
	const errors = { Username: ['Already taken'] };
	mockCms(() => Response.json({ errors }, validation));

	const result = await submitAccount(event, 'register');
	assert.deepEqual(result.data, { kind: 'register', errors });
});

test('reset validation never returns either password, the member ID or either token', async () => {
	const event = post('/choose/', {
		...csrf,
		Password: 'private',
		ConfirmPassword: 'different',
		Token: 'link+code',
		MemberId: 'example-id'
	});
	const errors = { ConfirmPassword: ['Passwords do not match.'] };
	const calls = mockCms(() => Response.json({ errors }, validation));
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

test('recovery and reset set static confirmations and redirect to published pages', async () => {
	const calls = mockCms(() => new Response(null, { status: 204 }));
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

test('login and registration do not redirect on a 204 with a missing or incomplete replacement', async () => {
	const headers = new Headers();
	const calls = mockCms(() => new Response(null, { status: 204, headers }));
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

test('login and registration redirect to published destinations after setting the identity', async () => {
	const headers = { 'set-cookie': `${identity}=signed-in; Path=/; HttpOnly; SameSite=Lax` };
	mockCms(() => new Response(null, { status: 204, headers }));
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

test('site-wide logout clears the identity and redirects home only after CMS success', async () => {
	let status = 401;
	mockCms(() => new Response(null, { status }));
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

test('logout signs out before reading settings and falls back to the local root', async () => {
	const event = post('/events/?/logout');
	event.cookies.set(identity, 'prior');
	const fetch = vi
		.spyOn(globalThis, 'fetch')
		.mockResolvedValueOnce(new Response(null, { status: 204 }))
		.mockImplementation(async () => new Response(null, { status: 503 }));

	await assert.rejects(logout(event), { status: 303, location: '/' });
	assert.equal(new Request(...fetch.mock.calls[0]).url, 'https://cms.test/api/account/logout');
	assert.equal(event.cookies.get(identity), undefined);
});

test('login preserves a CMS rate limit response', async () => {
	mockCms(() => new Response(null, { status: 429 }));
	await assert.rejects(submitAccount(post('/enter/'), 'login'), { status: 429 });
});

function profilePost(fields: Record<string, string> | URLSearchParams = csrf, path = '/me/') {
	const event = post(path + '?/profile&from=join', fields);
	event.cookies.set(identity, 'member');
	return event;
}

test('profile saves reject anonymous, cross-origin and malformed requests and other paths', async () => {
	const calls = mockCms(() => new Response(null, { status: 204 }));
	await assert.rejects(saveProfile(post('/me/?/profile&from=join')), { status: 403 });
	const crossOrigin = profilePost();
	crossOrigin.request.headers.set('origin', 'https://other.test');
	await assert.rejects(saveProfile(crossOrigin), { status: 403 });
	await assert.rejects(saveProfile(profilePost({})), { status: 400 });
	for (const name of ['skill', 'group', 'originalSkills', 'originalGroups']) {
		const malformed = profilePost({ ...csrf, [name]: 'invalid' });
		await assert.rejects(saveProfile(malformed), { status: 400 }, name);
	}
	await assert.rejects(saveProfile(profilePost(csrf, '/other/')), { status: 404 });
	assert.equal(calls.length, 0);
});

test('a profile save reports an expired session without retrying or reading a new token', async () => {
	const calls = mockCms(() => new Response(null, { status: 401 }));
	await assert.rejects(saveProfile(profilePost()), { status: 401 });
	assert.equal(calls.length, 1);
	assert.equal(calls[0].method, 'POST');
	assert.equal(calls[0].url, 'https://cms.test/api/account/profile');
});

test('profile saves send original selections separately and redirect without a message', async () => {
	const calls = mockCms(() => new Response(null, { status: 204 }));
	const skill = crypto.randomUUID();
	const group = crypto.randomUUID();
	const secondSkill = crypto.randomUUID();
	const removedSkill = crypto.randomUUID();
	const removedGroup = crypto.randomUUID();
	const body = new URLSearchParams({
		...csrf,
		email: 'editor@example.test',
		FirstName: 'Ada',
		AboutText: '**About**',
		AvailableForHire: 'true',
		LinkedInUrl: 'https://example.test/',
		YouTubeUrl: 'https://video.test/',
		ImageToken: 'upload',
		ProfileImagePath: 'ignored',
		MemberId: 'ignored',
		originalSkills: removedSkill,
		originalGroups: removedGroup,
		skill,
		group
	});
	body.append('originalSkills', skill);
	body.append('skill', secondSkill);
	const event = profilePost(body);
	await assert.rejects(saveProfile(event), {
		status: 303,
		location: '/me/?from=join'
	});
	assert.equal(event.cookies.get('sgf-account-message'), undefined);
	assert.equal(calls.length, 1);
	assert.equal(calls[0].url, 'https://cms.test/api/account/profile');
	assert.equal(calls[0].headers.get('RequestVerificationToken'), 'submitted');
	assert.deepEqual(await calls[0].json(), {
		email: 'editor@example.test',
		firstName: 'Ada',
		lastName: null,
		jobTitle: null,
		imageToken: 'upload',
		aboutText: '**About**',
		originalSkills: [removedSkill, skill],
		originalGroups: [removedGroup],
		skills: [skill, secondSkill],
		groups: [group],
		city: null,
		state: null,
		availableForHire: true,
		availableForContractWork: false,
		twitterUrl: null,
		twitchUrl: null,
		facebookUrl: null,
		instagramUrl: null,
		linkedInUrl: 'https://example.test/',
		meetupUrl: null,
		websiteUrl: null,
		youTubeUrl: 'https://video.test/'
	});
});

test('profile saves distinguish clearing a picker from an initially empty selection', async () => {
	const calls = mockCms(() => new Response(null, { status: 204 }));
	const originalGroup = crypto.randomUUID();
	const skill = crypto.randomUUID();
	const event = profilePost({ ...csrf, originalGroups: originalGroup, skill });
	await assert.rejects(saveProfile(event), { status: 303 });

	const update = await calls[0].json();
	assert.deepEqual(update.originalSkills, []);
	assert.deepEqual(update.skills, [skill]);
	assert.deepEqual(update.originalGroups, [originalGroup]);
	assert.deepEqual(update.groups, []);
});

test('stale profile selections show a generic summary without the CMS message', async () => {
	mockCms(() =>
		Response.json(
			{ errors: { '': ['private'] } },
			{ status: 400, headers: { 'content-type': 'application/problem+json' } }
		)
	);
	const result = await saveProfile(profilePost());
	assert.equal(result.status, 400);
	assert.deepEqual(result.data, {
		kind: 'profile',
		errors: { '': ['Unable to update your profile.'] }
	});
});

test('profile validation returns only safe messages, without a token or a session read', async () => {
	const event = profilePost({ ...csrf, ImageToken: 'upload', FirstName: 'Editor', email: '' });
	const errors = {
		email: ['private'],
		originalSkills: ['private'],
		OriginalGroups: ['private'],
		memberId: ['ignored']
	};
	const calls = mockCms(() => Response.json({ errors }, validation));
	const result = await saveProfile(event);
	assert.equal(result.status, 400);
	assert.deepEqual(result.data, {
		kind: 'profile',
		errors: {
			Email: ['The Email field is required.'],
			Skills: ['The submitted value is invalid.'],
			Groups: ['The submitted value is invalid.']
		}
	});
	assert.equal(calls.length, 1);
});

test('profile errors explain the rejected fields without echoing input or unrecognized details', async () => {
	const event = profilePost({
		...csrf,
		email: 'editor@example.test',
		JobTitle: 'x'.repeat(256),
		AboutText: 'y'.repeat(256),
		ImageToken: 'private-upload'
	});
	const errors = {
		Email: ['A member with that email already exists.', 'editor@example.test'],
		jobTitle: ['private'],
		AboutText: ['private'],
		ImageToken: ['Upload your profile image again.', 'private-upload'],
		Skills: ['Select valid skills.'],
		groups: ['Select valid groups.'],
		'': ['The full name cannot exceed 255 characters.', 'private']
	};
	mockCms(() => Response.json({ errors }, validation));

	const result = await saveProfile(event);
	assert.deepEqual(result.data, {
		kind: 'profile',
		errors: {
			Email: ['A member with that email already exists.'],
			JobTitle: ['Use 255 characters or fewer.'],
			AboutText: ['The submitted value is invalid.'],
			ImageToken: ['Upload your profile image again.'],
			Skills: ['Select valid skills.'],
			Groups: ['Select valid groups.'],
			'': ['The full name cannot exceed 255 characters.']
		}
	});
});

test('profile email validation accepts only exact messages for the right field', async () => {
	const emailError = 'The Email field is not a valid e-mail address.';
	const errors = { email: [emailError], City: [emailError], State: [emailError + ' private'] };
	mockCms(() => Response.json({ errors }, validation));

	const result = await saveProfile(profilePost({ ...csrf, email: 'invalid' }));
	assert.deepEqual(result.data.errors, {
		Email: [emailError],
		City: ['The submitted value is invalid.'],
		State: ['The submitted value is invalid.']
	});
});

test('rejected profile verification does not mint a session token', async () => {
	const calls = mockCms(() =>
		Response.json(
			{ errors: { token: ['rejected'] } },
			{ status: 400, headers: { 'content-type': 'application/problem+json' } }
		)
	);
	const event = profilePost();
	await assert.rejects(saveProfile(event), { status: 400 });
	assert.equal(calls.length, 1);
});

test('the conduct link uses the picked page or stays absent', () => {
	const route = { startItem, path: '/policies/', queryString: '?section=community' };
	assert.equal(codeOfConductLink(route), '/policies/?section=community');
	assert.equal(codeOfConductLink(undefined), undefined);
	assert.equal(codeOfConductLink({ ...route, path: '//other.test' }), undefined);
});
