import { test, expect } from '../integration/fixtures.ts';

test('tabbing out of the profile editor closes fullscreen in either direction', async ({
	page,
	app
}) => {
	await page
		.context()
		.addCookies([{ name: '.AspNetCore.Identity.Application', value: 'editor', url: app.origin }]);
	await page.goto('/edit-profile/');
	const about = page.locator('.CodeMirror').getByRole('textbox', { name: 'About Text' });
	const fullscreen = page.locator('.CodeMirror-fullscreen');
	const city = page.getByRole('textbox', { name: 'City' });
	const browse = page.getByRole('button', { name: 'Browse', exact: true });

	await about.press('F11');
	await expect(fullscreen).toBeVisible();
	await page.keyboard.press('Tab');
	await expect(fullscreen).toHaveCount(0);
	await expect(city).toBeFocused();
	await expect(city).toBeInViewport();

	await expect(browse).toBeVisible();
	await about.press('F9');
	await expect(fullscreen).toBeVisible();
	await page.getByRole('button', { name: 'Bold', exact: true }).press('Shift+Tab');
	await expect(fullscreen).toHaveCount(0);
	await expect(browse).toBeFocused();
	await expect(browse).toBeInViewport();
});
