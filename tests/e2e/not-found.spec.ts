import { expect, test } from '../integration/fixtures.ts';

test('a missing page links back to the published Home URL', async ({ page }) => {
	await page.goto('/absent/');

	await expect(page).toHaveTitle('404: Page not found');
	const main = page.getByRole('main');
	await expect(main.getByRole('heading', { name: '404 Page not found' })).toBeVisible();
	await expect(main.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/?lang=en');
});
