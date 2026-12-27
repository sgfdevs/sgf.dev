import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { confirmation, signupAccepted, signupError } from '#lib/newsletter.ts';

const env = registerHooks({
	resolve(specifier, context, next) {
		if (specifier === '$app/env/private') {
			return {
				shortCircuit: true,
				url: 'data:text/javascript,export const CMS_URL="http://cms.test"'
			};
		}
		return next(specifier, context);
	}
});
const { POST } = await import('../../src/routes/api/newsletter/signup/+server.ts');
env.deregister();

const url = new URL('https://site.test/api/newsletter/signup');
const email = 'reader+updates@example.test';

function submit(body: BodyInit, origin = url.origin) {
	const request = new Request(url, {
		method: 'POST',
		headers: { origin, cookie: 'session=test', authorization: 'Bearer test' },
		body
	});
	return POST({ request, url });
}

test('signup acceptance requires the response marker and status, not the message', () => {
	const headers = { 'X-Newsletter-Accepted': 'true' };
	assert.equal(signupAccepted(new Response(null, { status: 200, headers })), true);
	assert.equal(signupAccepted(new Response(confirmation)), false);
	assert.equal(signupAccepted(new Response(null, { status: 204, headers })), false);
});

test('posts only the signup fields without credentials, redirects or caching', async (t) => {
	const fetch = t.mock.method(
		globalThis,
		'fetch',
		async () => new Response(null, { headers: { 'set-cookie': 'session=test' } })
	);

	const response = await submit(new URLSearchParams({ email, name: '', extra: 'ignored' }));
	assert.equal(response.status, 200);
	assert.equal(signupAccepted(response), true);
	assert.equal(await response.text(), confirmation);
	assert.equal(response.headers.get('cache-control'), 'no-store');
	assert.equal(response.headers.has('set-cookie'), false);

	assert.equal(fetch.mock.callCount(), 1);
	const [target, options] = fetch.mock.calls[0].arguments;
	assert.ok(target);
	const request = new Request(target, options);
	assert.equal(request.url, 'http://cms.test/api/newsletter/signup');
	assert.equal(request.method, 'POST');
	assert.equal(request.redirect, 'manual');
	assert.equal(request.credentials, 'omit');
	assert.equal(request.cache, 'no-store');
	assert.deepEqual([...request.headers.keys()], ['content-type']);
	assert.equal(
		request.headers.get('content-type')?.split(';')[0],
		'application/x-www-form-urlencoded'
	);

	const form = await request.formData();
	assert.deepEqual(
		[...form],
		[
			['email', email],
			['name', '']
		]
	);
});

test('a filled honeypot gets the same reply without contacting the CMS', async (t) => {
	const request = t.mock.method(globalThis, 'fetch', async () => new Response(null));
	const response = await submit(new URLSearchParams({ email, name: 'robot' }));
	assert.equal(response.status, 200);
	assert.equal(signupAccepted(response), true);
	assert.equal(await response.text(), confirmation);
	assert.equal(request.mock.callCount(), 0);
});

test('rejects cross-origin, non-form and invalid email submissions locally', async (t) => {
	const request = t.mock.method(globalThis, 'fetch', async () => new Response(null));
	const form = new URLSearchParams({ email });
	assert.equal((await submit(form, 'https://other.test')).status, 403);
	assert.equal((await submit(JSON.stringify({ email }))).status, 415);

	for (const invalid of [
		'',
		'no-at-sign',
		'no@domain',
		'user@.test',
		email + '\r\nother',
		'x'.repeat(320) + email
	]) {
		const response = await submit(new URLSearchParams({ email: invalid }));
		assert.equal(response.status, 400, invalid);
		assert.equal(await response.text(), signupError);
	}

	form.append('email', email);
	assert.equal((await submit(form)).status, 400);
	assert.equal(request.mock.callCount(), 0);
});

async function assertSignupFailure(response: Response) {
	assert.equal(response.status, 502);
	assert.equal(signupAccepted(response), false);
	assert.equal(response.headers.get('cache-control'), 'no-store');
	assert.equal(await response.text(), signupError);
}

const failures = {
	'a provider error containing the email': new Response(email, { status: 503 }),
	'a redirect': Response.redirect('https://other.test'),
	'an empty 204': new Response(null, { status: 204 }),
	'HTML with status 200': new Response('<html>proxy error</html>'),
	'JSON with status 200': Response.json(false)
};

for (const [reason, result] of Object.entries(failures)) {
	test(`signup rejects ${reason} without exposing the CMS response`, async (t) => {
		t.mock.method(globalThis, 'fetch', async () => result);
		const response = await submit(new URLSearchParams({ email }));
		await assertSignupFailure(response);
	});
}

test('signup fails when the CMS is unreachable', async (t) => {
	t.mock.method(globalThis, 'fetch', async () => {
		throw new TypeError('connection failed');
	});
	const response = await submit(new URLSearchParams({ email }));
	await assertSignupFailure(response);
});
