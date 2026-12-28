import type { Locator } from '@playwright/test';
import { expect, test } from '../integration/fixtures.ts';

const white = 'rgb(255, 255, 255)';
const pale = 'rgb(245, 247, 247)';
const black = 'rgb(0, 0, 0)';
const navy = 'rgb(21, 53, 87)';
const heading = 'rgb(21, 53, 88)';
const skyOnLight = 'rgb(53, 118, 170)';
const skyOnDark = 'rgb(117, 176, 222)';
const rowHover = 'oklab(0 0 0 / 0.075)';

const dotted = '0% 2px, 4px 2px';
const solid = '100% 2px, 4px 2px';
const inlineLink = { color: skyOnLight, inline: true };
const biographyLink = { color: navy, hover: skyOnLight, inline: true };
const navigationLink = { color: navy, hover: skyOnLight };

async function backgroundOf(label: Locator) {
	return label.evaluate((element) => {
		let current: Element | null = element;
		while (current) {
			const fill = getComputedStyle(current).backgroundColor;
			if (fill !== 'rgba(0, 0, 0, 0)') {
				return fill;
			}
			current = current.parentElement;
		}
	});
}

function edges(locator: Locator) {
	return locator.evaluate((element) => {
		const { left, right, top, bottom } = element.getBoundingClientRect();
		return { left, right, top, bottom };
	});
}

async function keyboardFocus(link: Locator, color = navy, label?: Locator) {
	await link.page().mouse.move(0, 0);
	await link.press('Tab');
	await expect(link).not.toBeFocused();
	if (label) {
		await expect(label).toHaveCSS('background-size', /^0% 2px/);
	}
	await link.page().keyboard.press('Shift+Tab');
	await expect(link).toBeFocused();
	await expect(link).toHaveCSS('outline', `2px solid ${color}`);
}

type LinkStyle = {
	label?: Locator;
	color: string;
	hover?: string;
	background?: string;
	hoverBackground?: string;
	inline?: boolean;
};

async function expectDottedUnderline(link: Locator) {
	await expect(link).toHaveCSS('background-size', dotted);
	await expect(link).toHaveCSS('background-repeat', 'no-repeat, repeat-x');
	await expect(link).toHaveCSS('box-decoration-break', 'clone');
	const color = await link.evaluate((a) => getComputedStyle(a).color);
	const layers = await link.evaluate((a) => getComputedStyle(a).backgroundImage);
	expect(layers).toContain(`radial-gradient(circle closest-side, ${color} 99%, rgba(0, 0, 0, 0))`);
}

async function expectSweep(link: Locator, style: LinkStyle) {
	const { label = link, color, hover = color, background = white } = style;
	await expect(label).toBeVisible();
	await expect(label).toHaveCSS('color', color);
	const highlight = style.inline ? solid : '100% 2px';
	if (style.inline) {
		await expectDottedUnderline(link);
	} else {
		await expect(label).toHaveCSS('background-size', '0% 2px');
	}
	expect(await backgroundOf(label), await link.innerText()).toBe(background);

	await link.hover();
	await expect(label).toHaveCSS('color', hover);
	await expect(label).toHaveCSS('background-size', highlight);
	const layers = await label.evaluate((element) => getComputedStyle(element).backgroundImage);
	expect(layers).toContain(`linear-gradient(${hover}, ${hover})`);
	await expect.poll(() => backgroundOf(label)).toBe(style.hoverBackground ?? background);
	await keyboardFocus(link, background === navy ? white : navy, label);
	await expect(label).toHaveCSS('background-size', highlight);
	await expect(label).toHaveCSS('transition-duration', '0s');
}

test('site logos, account navigation and footer links respond to pointer and keyboard', async ({
	page
}) => {
	await page.goto('/sign-in/');
	const header = page.getByRole('banner');
	const footer = page.getByRole('contentinfo');
	for (const region of [header, footer]) {
		const logo = region.getByRole('link', { name: 'River City Coders' });
		const image = logo.getByRole('img');
		await image.evaluate((img: HTMLImageElement) => img.decode());
		await expect(image).toHaveCSS('opacity', '1');
		await logo.hover();
		await expect(image).toHaveCSS('opacity', region === header ? '1' : '0.8');
		await keyboardFocus(logo);
	}

	const login = header.getByRole('link', { name: 'Login' });
	await expectSweep(login, { ...navigationLink, label: login.locator('span') });
	for (const name of ['Handbook', 'Chat']) {
		const link = footer.getByRole('link', { name });
		await expectSweep(link, { label: link.locator('span'), color: black, background: pale });
	}
});

test('a signed-in member can focus the profile and logout controls in the mobile menu', async ({
	page,
	context,
	app
}) => {
	await context.addCookies([
		{ name: '.AspNetCore.Identity.Application', value: 'member', url: app.origin }
	]);
	await page.setViewportSize({ width: 375, height: 750 });
	await page.goto('/jobs/');
	await page.getByRole('button', { name: 'Menu' }).click();
	const account = page.getByRole('navigation', { name: 'Account' });
	const profile = account.getByRole('link', { name: 'Robin Reed' });
	await expect(profile).toHaveAttribute('href', '/account/');
	const logout = account.getByRole('button', { name: 'Logout' });
	for (const item of [profile, logout]) {
		await expectSweep(item, { ...navigationLink, label: item.locator('span') });
	}
});

test('account links are distinguishable inside registration copy', async ({ page }) => {
	await page.goto('/join/');
	for (const name of ['Log in', 'Code of Conduct']) {
		await expectSweep(page.getByRole('main').getByRole('link', { name }), inlineLink);
	}
});

test('rich text, Markdown lists and linked images retain their cues', async ({ page }) => {
	await page.goto('/handbook/');
	const main = page.getByRole('main');
	const members = main.getByRole('link', { name: 'members' });
	await expect(members).toHaveCSS('transition-property', 'background-size, color');
	await expect(members).toHaveCSS('transition-duration', '0.175s, 0.175s');
	await expect(members).toHaveCSS('transition-timing-function', 'ease-out, ease-out');
	for (const name of ['members', 'club']) {
		await expectSweep(main.getByRole('link', { name, exact: true }), inlineLink);
	}
	const badge = main.getByRole('link', { name: 'Club badge' });
	await expect(badge).toHaveCSS('background-image', 'none');
	const image = badge.getByRole('img');
	await image.evaluate((img: HTMLImageElement) => img.decode());
	await badge.hover();
	await expect(image).toHaveCSS('opacity', '0.8');
	await keyboardFocus(badge);
	await expect(image).toHaveCSS('outline', `2px solid ${navy}`);
});

test('inline links stay identifiable with reduced motion and forced colors', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/handbook/');
	const members = page.getByRole('link', { name: 'members' });
	await expect(members).toHaveCSS('transition-duration', '0s');
	await page.emulateMedia({ forcedColors: 'active' });
	await expect(members).toHaveCSS('text-decoration-line', 'underline');
	await members.hover();
	await expect(members).toHaveCSS('text-decoration-style', 'double');
	await page.mouse.move(0, 0);
	await members.press('Tab');
	await expect(members).toHaveCSS('text-decoration-style', 'solid');
	await page.keyboard.press('Shift+Tab');
	await expect(members).toBeFocused();
	await expect(members).toHaveCSS('text-decoration-style', 'double');
});

test('club and board portrait links highlight their visible names', async ({ page }) => {
	await page.goto('/clubs/');
	const main = page.getByRole('main');
	const handbook = main.getByRole('link', { name: 'handbook' });
	const banner = main.getByRole('heading', { name: 'Groups' }).locator('..');
	const title = main.getByRole('heading', { name: 'Go Club' });
	expect((await edges(title)).top).toBeGreaterThanOrEqual((await edges(banner)).bottom);
	await expectSweep(handbook, { color: black, inline: true });
	const portrait = main.getByRole('link', { name: /Robin R\./ });
	await expectSweep(portrait, { label: portrait.getByText('Robin R.'), color: heading });

	await page.goto('/leaders/');
	for (const level of [2, 4]) {
		const name = page.getByRole('heading', { name: 'Robin Reed', level });
		const link = main.getByRole('link').filter({ has: name });
		await expectSweep(link, { label: name.locator('span'), color: heading });
	}
});

for (const [path, label, destination] of [
	['/clubs/go/', 'handbook', '/handbook/'],
	['/tools/', 'Go Club', '/clubs/go/'],
	['/community/people/Robin7', 'Go Club', '/clubs/go/']
]) {
	test(`biography and social links on ${path} remain readable`, async ({ page }) => {
		await page.route('https://www.youtube.com/**', (route) => route.abort());
		await page.goto(path);
		const main = page.getByRole('main');
		const social = main.getByRole('link', { name: 'LinkedIn' });
		const icon = social.locator('i');
		await expect(icon).toHaveCSS('font-family', '"Font Awesome 5 Brands"');
		await expect(icon).toHaveCSS('color', skyOnLight);
		await expectSweep(social, { color: navy, hover: skyOnLight });
		await social.hover();
		await expect(icon).toHaveCSS('color', skyOnLight);

		const bio = main.getByRole('link', { name: label });
		await expectSweep(bio, biographyLink);

		await bio.click();
		await expect(page).toHaveURL(destination);
		await page.goBack();
		await page.mouse.move(0, 0);
		await expectDottedUnderline(bio);

		// Browsers mask visited colors in getComputedStyle.
		const visited = await bio.evaluate((link) =>
			Array.from(document.styleSheets)
				.flatMap((sheet) => Array.from(sheet.cssRules))
				.filter(
					(rule): rule is CSSStyleRule =>
						rule instanceof CSSStyleRule &&
						rule.selectorText.includes(':visited') &&
						link.matches(rule.selectorText.replaceAll(':visited', ':any-link'))
				)
				.map((rule) => rule.style.color)
		);
		expect(visited).toEqual(['inherit']);
		await expect(bio.locator('..')).toHaveCSS('color', 'rgb(37, 65, 81)');
	});
}

test('forced colors keep keyboard-selected tabs and hovered buttons visible without motion', async ({
	page
}) => {
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
	await page.goto('/tools/');
	const main = page.getByRole('main');
	const selected = main.getByText('About', { exact: true });
	await expect(selected).toHaveCSS('text-decoration-line', 'underline');
	await expect(selected).toHaveCSS('text-decoration-style', 'double');
	await expect(selected).toHaveCSS('transition-duration', '0s');
	const archive = main.locator('label').getByText('Archive', { exact: true });
	await expect(archive).toHaveCSS('text-decoration-line', 'none');
	await archive.click();
	await expect(selected).toHaveCSS('text-decoration-line', 'none');
	await expect(archive).toHaveCSS('text-decoration-style', 'double');

	const visit = main.getByRole('link', { name: 'Visit Site' });
	await expect(visit).toHaveCSS('transition-duration', '0s');
	await expect(visit).toHaveCSS('border-style', 'solid');
	await visit.hover();
	await expect(visit).toHaveCSS('border-style', 'dashed');

	await page.route('https://www.youtube.com/**', (route) => route.abort());
	for (const { path, height, steps, name } of [
		{ path: '/tools/', height: 480, steps: 3, name: 'Jobs' },
		{ path: '/clubs/go/', height: 896, steps: 1, name: 'Leaders 2' }
	]) {
		await page.setViewportSize({ width: 375, height });
		await page.goto(path);
		await main.getByRole('radio', { name: 'About' }).focus();
		await selected.evaluate((text) => text.scrollIntoView({ block: 'end' }));
		for (let step = 0; step < steps; step++) {
			await page.keyboard.press('ArrowDown');
		}
		const radio = main.getByRole('radio', { name });
		await expect(radio).toBeFocused();
		await expect(radio).toBeChecked();
		const indicator = main.locator('label').getByText(name, { exact: true });
		await expect(indicator).toHaveCSS('text-decoration-style', 'double');
		await expect.soft(indicator).toBeInViewport({ ratio: 1 });
	}
});

for (const path of ['/clubs/go/', '/tools/']) {
	test(`long website links on ${path} wrap without covering adjacent social links`, async ({
		page
	}) => {
		await page.route('https://www.youtube.com/**', (route) => route.abort());
		await page.goto(path);
		const main = page.getByRole('main');
		const website = main.getByRole('link', { name: /^https:/ });
		const social = main.getByRole('link', { name: 'LinkedIn' });
		await page.evaluate(() => document.fonts.ready);
		for (const width of [320, 769]) {
			await page.setViewportSize({ width, height: 800 });
			const site = await edges(website);
			const adjacent = await edges(social);
			expect(site.left).toBeGreaterThanOrEqual(0);
			expect(site.right).toBeLessThanOrEqual(width);
			expect(adjacent.right).toBeLessThanOrEqual(width);
			if (width === 320 || site.right > adjacent.left) {
				expect(site.bottom).toBeLessThanOrEqual(adjacent.top);
			}
		}
	});
}

test('company header text and controls stay clear of the navy decoration on mobile', async ({
	page
}) => {
	await page.goto('/tools/');
	const header = page.getByRole('main').locator('header');
	const team = header.getByRole('link', { name: 'team' });
	const visit = header.getByRole('link', { name: 'Visit Site' });
	for (const width of [320, 769]) {
		await page.setViewportSize({ width, height: 800 });
		await expect(header).toHaveCSS('background-image', 'none');
		const artwork = await header.evaluate((h) =>
			['::before', '::after'].map((part) => getComputedStyle(h, part).content)
		);
		expect(artwork).toEqual(['none', 'none']);
		expect((await edges(team)).bottom).toBeLessThanOrEqual((await edges(visit)).top);
	}
	await expectSweep(team, biographyLink);
});

test('hovering a job cell highlights the row and its position link', async ({ page }) => {
	await page.goto('/jobs/');
	const row = page.getByRole('row', { name: /Go developer/ });
	const job = row.getByRole('link');
	await expectSweep(job, { color: 'rgb(33, 37, 41)', hoverBackground: rowHover });
	await job.press('Tab');
	await expect(job).toHaveCSS('background-size', '0% 2px');
	await row.hover();
	await expect(row).toHaveCSS('background-color', rowHover);
	await expect(job).toHaveCSS('background-size', '100% 2px');
	await page.mouse.down();
	expect(await job.evaluate((a) => a.matches(':active'))).toBe(true);
	await expect(job).toHaveCSS('color', 'rgb(33, 37, 41)');
	await page.mouse.up();
	await expect(page).toHaveURL('/tools/developer/');
	await expectSweep(page.getByRole('link', { name: 'company profile' }), inlineLink);
});

test('Dev Night links and linked portraits remain legible on navy', async ({ page }) => {
	await page.goto('/');
	const main = page.getByRole('main');
	const meetup = main.getByRole('link', { name: 'Profiling Go' });
	await expect(meetup).toHaveCSS('text-decoration-line', 'underline');
	await expectSweep(meetup, {
		label: meetup.locator('span'),
		color: white,
		hover: 'oklch(0.951 0.026 236.824)',
		background: navy
	});
	const presenter = main.getByRole('definition').getByRole('link', { name: 'Robin Reed' });
	const group = main.getByRole('link', { name: 'Go Club' });
	for (const link of [presenter, group]) {
		await expectSweep(link, { color: skyOnDark, hover: white, background: navy, inline: true });
	}
	const portrait = main
		.getByRole('link')
		.filter({ has: page.getByRole('img', { name: 'Robin Reed' }) });
	await portrait.hover();
	await expect(presenter).toHaveCSS('color', white);
	await expect(presenter).toHaveCSS('background-size', solid);
	await keyboardFocus(portrait, white);
});
