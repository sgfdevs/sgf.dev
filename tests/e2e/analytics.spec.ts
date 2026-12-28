import { test, expect } from '../integration/fixtures.ts';

const production = 'https://www.sgf.dev';
const endpoint = 'https://plausible.sgf.dev/api/event';

test.beforeEach(async ({ page, app }) => {
	// The official tracker ignores browsers controlled by WebDriver by default.
	await page.addInitScript(() => Object.assign(window, { __plausible: true }));
	await page.route(production + '/**', async (route) => {
		const url = new URL(route.request().url());
		const response = await route.fetch({
			url: app.origin + url.pathname + url.search,
			maxRedirects: 0
		});
		await route.fulfill({ response });
	});
});

test('an unconfigured server does not track even on the production hostname', async ({ page }) => {
	await page.goto(production + '/handbook/');
	await expect(page.getByRole('navigation', { name: 'Account' })).toBeVisible();
	expect(await page.evaluate(() => 'plausible' in window)).toBe(false);
});

const productionTest = test.extend({ serverOrigin: production });

productionTest('a different browser origin does not enable analytics', async ({ page }) => {
	await page.goto('/handbook/');
	await expect(page.getByRole('navigation', { name: 'Account' })).toBeVisible();
	expect(await page.evaluate(() => 'plausible' in window)).toBe(false);
});

productionTest(
	'Plausible counts settled public paths and never sends member URLs or query parameters',
	async ({ page }) => {
		const referrer = 'https://source.example.test/private/?token=secret';
		const clubs = production + '/clubs/';
		const group = clubs + 'go/';
		const views: string[] = [];
		const engagements: string[] = [];
		await page.route(endpoint, async (route) => {
			const request = route.request();
			const event = request.postDataJSON();
			expect(request.headers()['referer']).toBe(production + '/');
			expect(event.d).toBe('sgf.dev');
			if (event.n === 'pageview') {
				expect(event.r).toBe('https://source.example.test');
				views.push(event.u);
			} else {
				expect(event.n).toBe('engagement');
				expect(event.r).toBeUndefined();
				engagements.push(event.u);
			}
			await route.fulfill({ status: 202 });
		});
		await page.route('https://www.youtube.com/**', (route) => route.abort());
		await page.route('**/media/badge.svg', (route) =>
			route.fulfill({ path: 'tests/fixtures/storybook/pied-piper.svg' })
		);

		await page.goto(clubs + '?ref=private#fragment', { referer: referrer });
		await expect.poll(() => views).toEqual([clubs]);
		await page.getByRole('link', { name: 'Group Details' }).click();
		const leaders = page.getByText('Leaders 2');
		await expect(leaders).toBeVisible();
		await page.goBack();
		await expect(page.getByText('Sam B.')).toBeVisible();
		await page.goForward();
		await leaders.click();
		await page.getByRole('link', { name: /Robin Reed.*Profile/ }).click();
		await expect(page.getByRole('heading', { name: 'Robin Reed' })).toBeVisible();
		await page.goBack();
		await expect(leaders).toBeVisible();

		await expect.poll(() => views).toEqual([clubs, group, clubs, group, group]);
		expect(new Set(engagements)).toEqual(new Set([clubs, group]));
	}
);
