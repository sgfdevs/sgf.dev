import { expect, test } from '../integration/fixtures.ts';

const controls = [
	{ role: 'button', name: 'Sign Up', viewport: { width: 1280, height: 320 } },
	{ role: 'textbox', name: 'Email', viewport: { width: 375, height: 460 } }
] as const;

for (const { role, name, viewport } of controls) {
	test(`Back dismisses the newsletter dialog without focusing the ${name} ${role}`, async ({
		page
	}) => {
		await page.setViewportSize(viewport);
		await page.goto('/recover/');
		await page.getByRole('link', { name: 'Back to login' }).click();
		await expect(page.getByRole('button', { name: 'Login' })).toBeEnabled();

		const control = page.getByRole('contentinfo').getByRole(role, { name });
		await control.press('Enter');
		await expect(page.getByRole('button', { name: 'OK' })).toBeFocused();
		await page.goBack();
		await expect(page).toHaveURL('/recover/');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.locator('body')).toBeFocused();
	});
}
