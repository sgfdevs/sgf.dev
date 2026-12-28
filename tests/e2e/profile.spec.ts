import { test, expect } from '../integration/fixtures.ts';

test.beforeEach(async ({ page, context, app }) => {
	await context.addCookies([
		{ name: '.AspNetCore.Identity.Application', value: 'editor', url: app.origin }
	]);
	await page.goto('/edit-profile/');
});

test('Tab and Shift+Tab leave About Text without changing the Markdown', async ({ page }) => {
	const guide = page.getByRole('button', { name: 'Markdown Guide' });
	const about = page.getByRole('textbox', { name: 'About Text' });
	const biography = page.locator('textarea[name="AboutText"]');
	const markdown = '  - **Go Club**';

	await guide.press('Tab');
	await expect(about).toBeFocused();
	await page.keyboard.insertText(markdown);
	await page.keyboard.press('Tab');
	await expect(page.getByRole('textbox', { name: 'City' })).toBeFocused();
	await expect(biography).toHaveValue(markdown);

	await page.keyboard.press('Shift+Tab');
	await expect(about).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(guide).toBeFocused();
	await expect(biography).toHaveValue(markdown);
});

test('keyboard users can browse for and remove a rejected avatar', async ({ page }) => {
	const avatar = page.getByRole('group', { name: 'Update Profile Image' });
	const input = avatar.locator('input[type="file"]');
	const browse = avatar.getByRole('button', { name: 'Browse', exact: true });
	const remove = avatar.getByRole('button', { name: 'Remove' });

	// FilePond replaces the Browse label on its first render. Wait for a stable target.
	await browse.click({ trial: true });
	const chooserOpened = page.waitForEvent('filechooser');
	await page.getByRole('textbox', { name: 'Job Title' }).press('Tab');
	await expect(input).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(browse).toBeFocused();
	await page.keyboard.press('Enter');
	const chooser = await chooserOpened;
	await chooser.setFiles({
		name: 'notes.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('Notes')
	});

	await expect(avatar.getByText('File is of invalid type', { exact: true })).toBeVisible();
	await expect(browse).toBeHidden();
	await expect(avatar.getByRole('button', { name: 'Abort' })).toBeHidden();
	await page.keyboard.press('Tab');
	await expect(remove).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(remove).toHaveCount(0);
	await expect(browse).toBeVisible();
});

test('tabbing out of the profile editor closes fullscreen in either direction', async ({
	page
}) => {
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
