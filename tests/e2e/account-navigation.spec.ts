import type { Page } from '@playwright/test';
import { expect, test } from '../integration/fixtures.ts';

async function pauseAccountRequests(page: Page) {
	const release = Promise.withResolvers<void>();
	await page.route('/api/account*', async (route) => {
		await release.promise;
		await route.continue();
	});
	return release.resolve;
}

test.beforeEach(async ({ app, context }) => {
	await context.addCookies([
		{ name: '.AspNetCore.Identity.Application', value: 'editor', url: app.origin }
	]);
});

test('a successful login clears the previous member before the new session arrives', async ({
	page
}) => {
	await page.goto('/sign-in/?lang=en');
	const header = page.getByRole('banner');
	await expect(header.getByRole('link', { name: 'Robin Reed' })).toBeVisible();
	await page.getByLabel('Username').fill('casey');
	await page.getByLabel('Password', { exact: true }).fill('fictional');

	const resume = await pauseAccountRequests(page);
	await Promise.all([
		page.waitForRequest('/api/account'),
		page.getByRole('button', { name: 'Login' }).click()
	]);
	await expect(page).toHaveURL('/?lang=en');
	await expect(header).not.toContainText('Robin Reed');
	await expect(header.locator('form')).toHaveCount(0);
	await expect(header.getByRole('link', { name: 'Login' })).toBeHidden();

	resume();
	await expect(header.getByRole('link', { name: 'Casey Lane' })).toBeVisible();
});

test('account and footer controls stay mounted while navigation checks the session', async ({
	page
}) => {
	await page.goto('/handbook/');
	const account = page.getByRole('navigation', { name: 'Account' });
	const profile = account.getByRole('link', { name: 'Robin Reed' });
	const logout = account.getByRole('button', { name: 'Logout' });
	const signup = page.getByRole('contentinfo').getByRole('textbox', { name: 'Email' });
	const originalLogout = await logout.evaluateHandle((button) => button);
	const originalSignup = await signup.evaluateHandle((input) => input);
	await signup.fill('reader@example.test');

	const resume = await pauseAccountRequests(page);
	await Promise.all([page.waitForRequest('/api/account?profile'), profile.click()]);
	await expect(logout).toBeVisible();
	await expect(signup).toHaveValue('');
	await Promise.all([page.waitForRequest('/api/account'), page.goBack()]);
	await expect(profile).toBeVisible();
	await Promise.all([page.waitForRequest('/api/account?profile'), page.goForward()]);
	await expect(logout).toBeVisible();

	resume();
	await expect(page.getByRole('textbox', { name: 'City' })).toBeVisible();
	expect(await originalLogout.evaluate((button) => button.isConnected)).toBe(true);
	expect(await originalSignup.evaluate((input) => input.isConnected)).toBe(true);
});

test('a refresh clears the private profile immediately and a failure clears the header', async ({
	app,
	context,
	page
}) => {
	await page.goto('/handbook/');
	const profile = page.getByRole('link', { name: 'Robin Reed' });
	const city = page.getByRole('textbox', { name: 'City' });
	await profile.click();
	await expect(city).toBeVisible();

	const resume = await pauseAccountRequests(page);
	await context.addCookies([
		{ name: '.AspNetCore.Identity.Application', value: 'fictional', url: app.origin }
	]);
	await Promise.all([page.waitForRequest('/api/account?profile'), profile.click()]);
	await expect(city).toHaveCount(0);
	await expect(profile).toBeVisible();

	resume();
	await expect(page.getByRole('alert')).toHaveText('Accounts are temporarily unavailable');
	await expect(profile).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Logout' })).toHaveCount(0);
});
