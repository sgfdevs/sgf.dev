import { test, expect } from '../integration/fixtures.ts';

test('the signed-out editor is replaced by the published login page', async ({ page }) => {
	await page.goto('/handbook/');
	await page.goto('/edit-profile/?source=bookmark');

	await expect(page).toHaveURL('/sign-in/?lang=en');
	await expect(page.getByRole('button', { name: 'Login' })).toBeEnabled();
	await page.goBack();
	await expect(page).toHaveURL('/handbook/');
});

test('the editor stays open for a member until the session expires', async ({
	app,
	context,
	page
}) => {
	await context.addCookies([
		{ name: '.AspNetCore.Identity.Application', value: 'editor', url: app.origin }
	]);
	await page.goto('/edit-profile/');
	await expect(page.getByRole('textbox', { name: 'City' })).toBeVisible();

	await context.clearCookies();
	await page.getByRole('link', { name: 'Robin Reed' }).click();
	await expect(page).toHaveURL('/sign-in/?lang=en');
});

test('a failed session check shows the account error instead of redirecting', async ({
	app,
	context,
	page
}) => {
	await context.addCookies([
		{ name: '.AspNetCore.Identity.Application', value: 'fictional', url: app.origin }
	]);
	await page.goto('/edit-profile/');
	await expect(page.getByRole('alert')).toHaveText('Accounts are temporarily unavailable');
	await expect(page).toHaveURL('/edit-profile/');
});
