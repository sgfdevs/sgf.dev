import { test, expect } from '../integration/fixtures.ts';

test('the skip link moves keyboard focus past the header', async ({ page }) => {
	await page.goto('/clubs/');
	const skip = page.getByRole('link', { name: 'Skip to main content' });
	const main = page.getByRole('main');
	await expect(skip).not.toBeInViewport();

	await page.keyboard.press('Tab');
	await expect(skip).toBeFocused();
	await expect(skip).toBeInViewport();

	await page.keyboard.press('Enter');
	await expect(main).toBeFocused();

	await page.keyboard.press('Tab');
	await expect(main.getByRole('link').first()).toBeFocused();
});
