import { test, expect } from '../integration/fixtures.ts';

test('password recovery replaces the form with a one-time confirmation', async ({ page }) => {
	await page.goto('/recover/');
	const main = page.getByRole('main');
	const email = main.getByRole('textbox', { name: 'Email' });
	const send = main.getByRole('button', { name: 'Send reset link' });
	const confirmation = main.getByRole('status');

	await email.fill('reader@example.test');
	const [submission] = await Promise.all([
		page.waitForRequest((request) => request.method() === 'POST'),
		send.click()
	]);
	expect(submission.isNavigationRequest()).toBe(false);

	await expect(confirmation.getByRole('heading', { name: 'Check your email' })).toBeVisible();
	await expect(confirmation).toContainText(
		'If an account exists for that email, we sent a reset link.'
	);
	await expect(email).toBeHidden();

	await page.reload();
	await expect(send).toBeEnabled();
	await expect(confirmation).toBeHidden();
});

test('a failed form download does not announce an error before recovery confirmation', async ({
	app,
	page
}) => {
	await page.goto('/choose/');
	await expect(page.getByRole('navigation', { name: 'Account' })).toBeVisible();
	await page
		.context()
		.addCookies([{ url: app.origin, name: 'sgf-account-message', value: 'recovered' }]);

	const release = Promise.withResolvers<void>();
	await page.route('/api/account?form=forgottenPassword', async (route) => {
		await release.promise;
		await route.continue();
	});
	await page.route(`${app.origin}/**/*.js`, (route) => route.abort());

	const main = page.getByRole('main');
	const alert = main.getByRole('alert');
	await Promise.all([
		page.waitForEvent('requestfailed', (request) => request.resourceType() === 'script'),
		main.getByRole('link', { name: 'Request a new reset link' }).click()
	]);
	await expect(main.getByRole('heading', { name: 'Forgot your password?' })).toBeVisible();
	await expect(alert).toHaveCount(0);

	release.resolve();
	await expect(main.getByRole('status')).toContainText('Check your email');
	await main.getByRole('link', { name: 'Back to login' }).click();
	await expect(alert).toHaveText('Accounts are temporarily unavailable');
});
