import { expect, test } from './fixtures.ts';

test('redirects to the published path and renders the page and its metadata on the server', async ({
	request,
	baseURL
}) => {
	const redirect = await request.get('/handbook?ref=a%2Fb', { maxRedirects: 0 });
	expect(redirect.status()).toBe(308);
	expect(redirect.headers()['location']).toBe('/handbook/?ref=a%2Fb');

	const page = await request.get('/handbook/?ref=a%2Fb', { maxRedirects: 0 });
	expect(page.status()).toBe(200);
	const html = await page.text();
	expect(html).toMatch(/<h1\b[^>]*>Community handbook<\/h1>/);
	expect(html).toContain('<title>Community handbook | River City Coders</title>');
	expect(html).toContain(
		'<meta name="description" content="Meet the River City coding community."'
	);
	expect(html).toContain(`<meta property="og:url" content="${baseURL}/handbook/"`);
});

test('rejects unsupported content before redirecting', async ({ request }) => {
	const response = await request.get('/events', { maxRedirects: 0 });
	expect(response.status()).toBe(404);
});

test('redirects the backoffice shortcuts to the configured public URL', async ({ request }) => {
	for (const path of ['/cms', '/cms/', '/umbraco', '/umbraco/']) {
		const response = await request.get(`${path}?token=fictional&next=https://other.test/`, {
			headers: { 'x-forwarded-host': 'other.test', authorization: 'Bearer fictional' },
			maxRedirects: 0
		});
		expect(response.status(), path).toBe(307);
		expect(response.headers()['location'], path).toBe('https://editors.example.test/umbraco');
		expect(response.headers()['cache-control'], path).toBe('private, no-store');
		expect(response.headers()['referrer-policy'], path).toBe('no-referrer');
	}

	const head = await request.head('/umbraco/', { maxRedirects: 0 });
	expect(head.status()).toBe(307);
	expect(head.headers()['location']).toBe('https://editors.example.test/umbraco');

	const post = await request.post('/cms/', { data: {}, maxRedirects: 0 });
	expect(post.status()).toBe(405);
});

test('keeps encoded paths and Umbraco APIs out of backoffice redirects', async ({ request }) => {
	for (const path of ['/%75mbraco', '/umbraco/openapi/delivery.json']) {
		const response = await request.get(path, { maxRedirects: 0 });
		expect(response.status(), path).toBe(404);
	}
});

test('forwards raw /cms subpaths and queries to Skybrud without credentials', async ({
	request
}) => {
	const temporary = await request.get('/cms/caf%C3%A9?ref=a%2Fb&ref=c%20d', {
		headers: { cookie: 'visitor=fictional', authorization: 'Bearer fictional' },
		maxRedirects: 0
	});
	expect(temporary.status()).toBe(307);
	expect(temporary.headers()['location']).toBe('https://example.test/meet?day=1#map');
	expect(temporary.headers()['cache-control']).toBe('private, no-store');

	const permanent = await request.head('/cms/caf%C3%A9', { maxRedirects: 0 });
	expect(permanent.status()).toBe(301);
	expect(permanent.headers()['location']).toBe('/handbook/');
	expect(permanent.headers()['cache-control']).toBe('private, no-store');
});

test('skips shortcut lookup for private queries', async ({ request }) => {
	const keys = [
		'token',
		'requestToken',
		'imageToken',
		'oauth_token',
		'verificationToken',
		'X-Amz-Signature',
		'X-Amz-Credential'
	];
	for (const key of keys) {
		const response = await request.get(`/cms/caf%C3%A9?ref=a&${key}=fictional`, {
			maxRedirects: 0
		});
		expect(response.status(), key).toBe(404);
	}
});

test('distinguishes missing content from an unavailable CMS', async ({ request }) => {
	const missing = await request.get('/absent/', { maxRedirects: 0 });
	expect(missing.status()).toBe(404);

	const lookupFailure = await request.get('/absent/?ref=offline', { maxRedirects: 0 });
	expect(lookupFailure.status()).toBe(503);

	const unavailable = await request.get('/unavailable/', { maxRedirects: 0 });
	expect(unavailable.status()).toBe(503);
	expect(unavailable.headers()['referrer-policy']).toBe('strict-origin');
	const html = await unavailable.text();
	expect(html).toContain('<title>503: Page unavailable</title>');
	expect(html).toContain('Please try again later.');
	expect(html).toContain('Go home');
});

test('distinguishes a malformed path from a missing page', async ({ request }) => {
	const response = await request.get('/%ZZ');
	expect(response.status()).toBe(400);
	const html = await response.text();
	expect(html).toContain('<title>400: Request failed</title>');
	expect(html).toContain('Check your request and try again.');
	expect(html).not.toContain('Page not found');
});

const offlineTest = test.extend({ cmsOffline: true });

offlineTest('offers a way home without the site layout when settings fail', async ({ request }) => {
	const response = await request.get('/handbook/');
	expect(response.status()).toBe(503);
	const html = await response.text();
	expect(html).toContain('<title>503: Page unavailable</title>');
	expect(html).toContain('<a href="/">Go home</a>');
	expect(html).not.toContain('Site settings');
});

test('unrelated query parameters leave public page caching unchanged', async ({ request }) => {
	const handbook = await request.get('/handbook/');
	const page = await request.get('/handbook/?token=edition&memberId=author');
	expect(handbook.status()).toBe(200);
	expect(page.status()).toBe(200);
	expect(page.headers()['cache-control']).toBe(handbook.headers()['cache-control']);
	expect(page.headers()['cache-control'] ?? '').not.toContain('no-store');
});

test('keeps anonymous account responses and session errors private', async ({ request }) => {
	const account = await request.get('/api/account', { maxRedirects: 0 });
	expect(account.status()).toBe(200);
	expect(account.headers()['cache-control']).toBe('private, no-store');

	const unavailable = await request.get('/api/account', {
		headers: { cookie: '.AspNetCore.Identity.Application=fictional' },
		maxRedirects: 0
	});
	expect(unavailable.status()).toBe(503);
	expect(unavailable.headers()['cache-control']).toBe('private, no-store');
});

test('protects the reset page and its redirect without a reset query', async ({ request }) => {
	const redirect = await request.get('/choose', { maxRedirects: 0 });
	expect(redirect.status()).toBe(308);
	expect(redirect.headers()['location']).toBe('/choose/');
	expect(redirect.headers()['cache-control']).toBe('private, no-store');
	expect(redirect.headers()['referrer-policy']).toBe('strict-origin');

	const page = await request.get('/choose/', { maxRedirects: 0 });
	expect(page.status()).toBe(200);
	expect(page.headers()['cache-control']).toBe('private, no-store');
	expect(page.headers()['referrer-policy']).toBe('strict-origin');
});

test('keeps password reset links private', async ({ request, baseURL }) => {
	const reset = await request.get('/choose/?memberId=demo&token=fictional', { maxRedirects: 0 });
	expect(reset.status()).toBe(200);
	expect(reset.headers()['cache-control']).toBe('private, no-store');
	expect(reset.headers()['referrer-policy']).toBe('strict-origin');
	expect(await reset.text()).toContain(`<meta property="og:url" content="${baseURL}/choose/"`);
});
