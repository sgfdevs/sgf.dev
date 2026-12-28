import { test, expect } from '../integration/fixtures.ts';

test('the first Tab skips the header before and after client navigation', async ({ page }) => {
	await page.goto('/clubs/?ref=team');
	const skip = page.getByRole('link', { name: 'Skip to main content' });
	const main = page.getByRole('main');
	await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();
	await expect(skip).toHaveAttribute('href', '#main-content');
	await expect(skip).not.toBeInViewport();

	await page.keyboard.press('Tab');
	await expect(skip).toBeFocused();
	await expect(skip).toBeInViewport({ ratio: 1 });
	await expect(skip).toHaveCSS('outline-style', 'solid');
	await page.keyboard.press('Enter');
	await expect(main).toBeFocused();
	await expect(skip).not.toBeInViewport();
	await expect(page).toHaveURL('/clubs/?ref=team#main-content');
	await expect(main.getByRole('heading', { level: 1, name: 'Groups' })).toBeInViewport();

	await page.keyboard.press('Tab');
	await expect(main.getByRole('link', { name: 'Group Details' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(main.getByRole('link', { name: /Robin R\./ })).toBeFocused();

	const documents: string[] = [];
	page.on('request', (request) => {
		if (request.isNavigationRequest()) {
			documents.push(request.url());
		}
	});
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL('/community/people/Robin7?lang=en');
	await expect(main.getByRole('heading', { level: 1, name: 'Robin Reed' })).toBeVisible();
	expect(documents).toEqual([]);

	await page.keyboard.press('Tab');
	await expect(skip).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(main).toBeFocused();
	await expect(page).toHaveURL('/community/people/Robin7?lang=en#main-content');
	await page.keyboard.press('Tab');
	await expect(main.getByRole('tab', { name: 'About' })).toBeFocused();
});

test.describe('narrow screens without JavaScript', () => {
	test.use({
		viewport: { width: 320, height: 568 },
		javaScriptEnabled: false,
		forcedColors: 'active'
	});

	test('the skip link bypasses the collapsed menu in forced colors', async ({ page }) => {
		await page.goto('/team/?ref=club');
		const skip = page.getByRole('link', { name: 'Skip to main content' });
		const menu = page.getByRole('button', { name: 'Menu' });

		await page.keyboard.press('Tab');
		await expect(skip).toBeFocused();
		await expect(skip).toBeInViewport({ ratio: 1 });
		await expect(skip).toHaveCSS('outline-style', 'solid');
		await page.keyboard.press('Tab');
		await expect(
			page.getByRole('banner').getByRole('link', { name: 'River City Coders' })
		).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(menu).toBeFocused();
		await expect(menu).toHaveAttribute('aria-expanded', 'false');

		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Enter');
		await expect(page.getByRole('main')).toBeFocused();
		await expect(page).toHaveURL('/team/?ref=club#main-content');
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Go', exact: true })).toBeFocused();
	});
});
