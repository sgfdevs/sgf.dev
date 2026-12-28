import { test, expect } from '../integration/fixtures.ts';

test('password recovery replaces the form with a one-time confirmation', async ({ page }) => {
	await page.goto('/recover/');
	const main = page.getByRole('main');
	const email = main.getByRole('textbox', { name: 'Email' });
	const send = main.getByRole('button', { name: 'Send reset link' });
	const confirmation = main.getByRole('status');

	await expect(send).toHaveCSS('height', '40px');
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
