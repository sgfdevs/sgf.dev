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

test('distinguishes missing content from an unavailable CMS', async ({ request }) => {
	const missing = await request.get('/absent/', { maxRedirects: 0 });
	expect(missing.status()).toBe(404);

	const unavailable = await request.get('/unavailable/', { maxRedirects: 0 });
	expect(unavailable.status()).toBe(503);
});

test('keeps anonymous account responses and password reset links private', async ({
	request,
	baseURL
}) => {
	const account = await request.get('/api/account', { maxRedirects: 0 });
	expect(account.status()).toBe(200);
	expect(account.headers()['cache-control']).toBe('private, no-store');

	const reset = await request.get('/choose/?memberId=demo&token=fictional', { maxRedirects: 0 });
	expect(reset.status()).toBe(200);
	expect(reset.headers()['cache-control']).toBe('private, no-store');
	expect(reset.headers()['referrer-policy']).toBe('strict-origin');
	expect(await reset.text()).toContain(`<meta property="og:url" content="${baseURL}/choose/"`);
});
