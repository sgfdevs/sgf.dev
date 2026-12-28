import { expect, test } from '../integration/fixtures.ts';

const navy = 'rgb(21, 53, 87)';
const skyOnLight = 'rgb(53, 118, 170)';
const white = 'rgb(255, 255, 255)';

function backdrop(element: Element) {
	const transparent = 'rgba(0, 0, 0, 0)';
	let layer = element;
	while (layer.parentElement && getComputedStyle(layer).backgroundColor === transparent) {
		layer = layer.parentElement;
	}
	return getComputedStyle(layer).backgroundColor;
}

test.beforeEach(async ({ page, context, app }) => {
	await context.addCookies([
		{ name: '.AspNetCore.Identity.Application', value: 'member', url: app.origin }
	]);
	await page.goto('/account/');
});

test('Tab crosses the formatting tools and About Text without changing the biography', async ({
	page
}) => {
	const toolbar = page.getByRole('toolbar');
	const bold = toolbar.getByRole('button', { name: 'Bold' });
	const guide = toolbar.getByRole('button', { name: 'Markdown Guide' });
	const editor = page.getByRole('textbox', { name: 'About Text' });
	const skill = page.getByRole('checkbox', { name: 'Go' });
	const biography = page.locator('textarea[name="AboutText"]');
	const original = await biography.inputValue();

	async function expectToolbar(opacity: string, buttonFill: string) {
		await expect(toolbar).toHaveCSS('opacity', opacity);
		expect(await toolbar.evaluate(backdrop)).toBe(white);
		await expect(bold).toHaveCSS('background-color', buttonFill);
		await expect(bold.locator('i')).toHaveCSS('color', 'rgb(44, 62, 80)');
	}

	await expectToolbar('0.6', 'rgba(0, 0, 0, 0)');
	await bold.hover();
	await expectToolbar('0.8', 'rgb(252, 252, 252)');
	await expect(bold).toHaveCSS('outline', `1px solid ${navy}`);
	await page.mouse.move(0, 0);
	await page.getByRole('button', { name: 'Browse', exact: true }).press('Tab');
	await expect(toolbar).toHaveCSS('opacity', '1');
	for (const tool of await toolbar.getByRole('button').all()) {
		await expect(tool).toBeFocused();
		await expect(tool).toBeInViewport({ ratio: 1 });
		await expect(tool).toHaveCSS('outline', `2px solid ${navy}`);
		await page.keyboard.press('Tab');
	}
	await expect(editor).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(skill).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(editor).toBeFocused();
	await expect(biography).toHaveValue(original);

	await page.keyboard.press('Control+]');
	await expect(biography).toHaveValue(`\t${original}`);
	await page.keyboard.press('Control+[');
	await expect(biography).toHaveValue(original);
	await page.keyboard.press('Shift+Tab');
	await expect(guide).toBeFocused();

	const fullscreen = toolbar.getByRole('button', { name: 'Toggle Fullscreen' });
	await page.keyboard.press('Shift+Tab');
	await expect(fullscreen).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(fullscreen).toHaveAttribute('aria-pressed', 'true');
	await page.keyboard.press('Tab');
	await expect(guide).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(editor).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
	await expect(skill).toBeFocused();
	await expect(skill).toBeInViewport();
});

test('Tab skips the covered editor and empty image links in preview', async ({ page, app }) => {
	const toolbar = page.getByRole('toolbar');
	const preview = toolbar.getByRole('button', { name: 'Toggle Preview' });
	await expect(preview).toBeVisible();
	await expect(page.locator('.CodeMirror')).toHaveCSS('background-color', white);
	await expect(page.locator('.cm-link', { hasText: 'Go Club' })).toHaveCSS('color', skyOnLight);
	await expect(page.locator('.cm-url', { hasText: '/clubs/go/' })).toHaveCSS('color', navy);

	await page.getByRole('textbox', { name: 'About Text' }).press('Control+Home');
	await page.keyboard.type(
		'[![Missing](/fictional.png)](/missing/) [**![Missing](/fictional.png)**](/nested/ "Nested") '
	);
	await page.keyboard.press('Control+End');
	await page.keyboard.insertText(` [![](${app.cmsOrigin}/media/badge.svg)](/club/)`);
	await preview.press('Enter');
	await expect(preview).toHaveAttribute('aria-pressed', 'true');
	await expect(preview).toHaveCSS('background-color', navy);
	await expect(preview).toHaveCSS('color', white);
	await expect(toolbar.getByRole('button', { name: 'Bold' })).toBeDisabled();

	const club = page.getByRole('main').getByRole('link', { name: 'Go Club' });
	const previewPaper = 'rgb(250, 250, 250)';
	await expect(club).toHaveAttribute('href', '/clubs/go/');
	await expect(club).toHaveCSS('color', skyOnLight);
	expect(await club.evaluate(backdrop)).toBe(previewPaper);
	await expect(club).toHaveCSS('background-image', /linear-gradient.*radial-gradient/);
	await expect(club).toHaveCSS('background-size', '0% 2px, 4px 2px');
	await club.hover();
	await expect(club).toHaveCSS('background-size', '100% 2px, 4px 2px');
	await expect(club).toHaveCSS('color', skyOnLight);
	expect(await club.evaluate(backdrop)).toBe(previewPaper);
	await page.mouse.move(0, 0);
	await toolbar.getByRole('button', { name: 'Markdown Guide' }).press('Tab');
	await expect(club).toBeFocused();
	await expect(club).toHaveCSS('outline', `2px solid ${navy}`);
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: '/club/' })).toBeFocused();
});

test('Tab follows links as the side preview scrolls and Escape returns to the editor', async ({
	page
}) => {
	await page.setViewportSize({ width: 768, height: 950 });
	const editor = page.getByRole('textbox', { name: 'About Text' });
	const preview = page.locator('.editor-preview-side');
	const names = Array.from({ length: 7 }, (_, i) => `Club ${i + 1}`);
	const markdown = names.map((name) => `[${name}](/clubs/)`).join('\n' + 'Line\n'.repeat(12));

	await expect(page.getByRole('toolbar')).toBeVisible();
	await editor.press('Control+a');
	await page.keyboard.insertText(markdown);
	await page.keyboard.press('Control+Home');
	await page.keyboard.press('F9');
	await expect(preview).toBeVisible();
	for (const name of names) {
		await page.keyboard.press('Tab');
		const link = preview.getByRole('link', { name });
		await expect(link).toBeInViewport();
		await expect(link).toBeFocused();
	}

	await page.keyboard.press('Escape');
	await expect(preview).toBeHidden();
	await expect(editor).toBeFocused();
});

test('Ctrl+P shows keyboard focus after pointer formatting', async ({ page }) => {
	const toolbar = page.getByRole('toolbar');
	await toolbar.getByRole('button', { name: 'Bold' }).click();
	await page.mouse.move(0, 0);
	await page.keyboard.press('Control+p');

	const preview = toolbar.getByRole('button', { name: 'Toggle Preview' });
	await expect(preview).toBeFocused();
	await expect(preview).toHaveCSS('outline', `2px solid ${white}`);
});

test('a white avatar keeps the keyboard controls visible', async ({ page }) => {
	const avatar = page.getByRole('group', { name: 'Update Profile Image' });
	const input = avatar.locator('input[type="file"]');
	const whiteImage = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAASwAAAEsAQAAAABRBrPYAAAAPklEQVRo3u3KMQEAAAgDoPVPawNXQX+4yV5MNE3TNE3TNE3TNE3TNE3TNE3TNE3TNE3TNE3TNE3TNE3TtH8rR5FMeQQg1uwAAAAASUVORK5CYII=',
		'base64'
	);
	const browse = avatar.getByRole('button', { name: 'Browse', exact: true });
	await browse.hover();
	await expect(browse).toHaveCSS('background-size', '100% 2px, 100% 1px');
	await page.mouse.move(0, 0);

	// Playwright enables Chromium's file chooser interception asynchronously on subscription.
	const chooserOpened = page.waitForEvent('filechooser');
	await page.getByRole('textbox', { name: 'Job Title' }).press('Tab');
	await expect(input).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(browse).toBeFocused();
	await expect(browse).toHaveCSS('outline', `2px solid ${navy}`);
	await page.keyboard.press('Enter');
	const chooser = await chooserOpened;
	await chooser.setFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: whiteImage });

	const status = avatar.locator('.filepond--file-status');
	await expect(status).toContainText('Upload complete');
	await expect(status).toHaveCSS('background-color', navy);
	await expect(status).toHaveCSS('color', white);
	await expect(status.getByText('tap to undo')).toHaveCSS('opacity', '1');
	const remove = avatar.getByRole('button', { name: 'Remove' });
	await expect(remove).toHaveCSS('background-color', navy);
	await expect(remove).toHaveCSS('color', white);
	await remove.hover();
	await expect(remove).toHaveCSS('outline', `1px solid ${white}`);
	await page.mouse.move(0, 0);
	await input.press('Tab');
	await expect(remove).toBeFocused();
	await expect(remove).toHaveCSS('outline', `2px solid ${white}`);
	await expect(remove).toHaveCSS('box-shadow', `${navy} 0px 0px 0px 5px`);
	await page.keyboard.press('Enter');
	await expect(remove).toHaveCount(0);
	await expect(browse).toBeVisible();
});

test('invalid image instructions fit beside Remove on a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 740 });
	const avatar = page.getByRole('group', { name: 'Update Profile Image' });
	const browse = avatar.getByRole('button', { name: 'Browse', exact: true });
	const chooserOpened = page.waitForEvent('filechooser');
	await browse.hover({ trial: true });
	await browse.press('Space');
	const chooser = await chooserOpened;
	await chooser.setFiles({
		name: 'notes.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('Notes')
	});

	const status = avatar.locator('.filepond--file-status');
	const remove = avatar.getByRole('button', { name: 'Remove' });
	await expect(status).toContainText('File is of invalid type');
	await expect(status).toHaveCSS('opacity', '1');
	await expect(remove).toHaveCSS('opacity', '1');
	await expect(status.getByText(/Expects image/)).toBeInViewport({ ratio: 1 });
	await expect(status).toBeInViewport({ ratio: 1 });
	await expect(remove).toBeInViewport({ ratio: 1 });
	const buttonRight = await remove.evaluate((button) => button.getBoundingClientRect().right);
	const messageLeft = await status.evaluate((message) => message.getBoundingClientRect().left);
	expect(messageLeft).toBeGreaterThan(buttonRight);
});
