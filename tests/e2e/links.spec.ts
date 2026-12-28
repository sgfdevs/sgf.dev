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

function textBounds(locator: Locator) {
	return locator.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		const { top, bottom, left, right } = range.getBoundingClientRect();
		return { top, bottom, left, right, lines: range.getClientRects().length };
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

test('names only unlabeled Markdown image links and skips empty anchors', async ({ page }) => {
	await page.goto('/handbook/');

	const main = page.getByRole('main');
	const club = main.getByRole('link', { name: '/club/' });
	await expect(club.locator('img')).toHaveAttribute('alt', '');
	await expect(club).toHaveAttribute('href', '/club/');

	const events = main.getByRole('link', { name: 'https://events.example.test/meet/', exact: true });
	await expect(events).toHaveAttribute(
		'href',
		'https://events.example.test/meet/?date=today#schedule'
	);
	await club.focus();
	await page.keyboard.press('Tab');
	await expect(events).toBeFocused();

	const gallery = main.getByRole('link', { name: 'Gallery' });
	await expect(gallery).toHaveAttribute('aria-label', 'Gallery');
	await expect(gallery.locator('img')).toHaveAttribute('title', 'Gallery');

	for (const name of ['News', 'Team', 'Details']) {
		const link = main.getByRole('link', { name, exact: true });
		await expect(link).toBeVisible();
		await expect(link).not.toHaveAttribute('aria-label');
	}
	await expect(main.locator('a[href="/details/"]')).toHaveCount(1);
	const target = main.locator('a[name="agenda"]');
	await expect(target).toHaveCount(1);
	await expect(target).not.toHaveAttribute('href');
});

test('relative image links follow client navigation between pages with shared Markdown', async ({
	page
}) => {
	await page.goto('/other/');
	const imageLink = page.locator('main a[href="local/?day=today#agenda"]');
	await expect(imageLink).toHaveAccessibleName('/other/local/');

	await page.getByRole('link', { name: 'Handbook', exact: true }).click();
	await expect(page).toHaveURL('/handbook/');
	await expect(imageLink).toHaveJSProperty('pathname', '/handbook/local/');
	await expect(imageLink).toHaveAccessibleName('/handbook/local/');
});

test('a linked block underlines each line and outlines the wrapped heading on focus', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/handbook/');
	const link = page.getByRole('link', { name: /How to join/ });
	const heading = link.getByRole('heading');
	expect((await textBounds(heading)).lines).toBeGreaterThan(1);
	await expect(heading).toHaveCSS('color', skyOnLight);
	expect(await backgroundOf(heading)).toBe(white);
	await expect(link).toHaveCSS('text-decoration-line', 'underline');
	await expect(link).toHaveCSS('text-decoration-style', 'dotted');
	await heading.hover();
	await expect(heading).toHaveCSS('color', skyOnLight);
	expect(await backgroundOf(heading)).toBe(white);
	await expect(link).toHaveCSS('text-decoration-style', 'solid');
	await keyboardFocus(link);
	await expect(heading).toHaveCSS('outline', `2px solid ${navy}`);
});

test('inline links stay identifiable with reduced motion and forced colors', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/handbook/');
	const members = page.getByRole('link', { name: 'members' });
	await expect(members).toHaveCSS('transition-duration', '0s');
	await page.emulateMedia({ forcedColors: 'active' });
	for (const region of [page.getByRole('banner'), page.getByRole('contentinfo')]) {
		const logo = region.getByRole('img', { name: 'River City Coders' });
		const backing = await logo.evaluate((img) =>
			decodeURIComponent(getComputedStyle(img).backgroundImage)
		);
		expect(backing).toMatch(/background:\s*(white|#fff)\b/i);
	}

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

test('a long public URL in a member biography fits the narrow viewport', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/community/people/Robin7');
	await page.evaluate(() => document.fonts.ready);
	const link = page.getByRole('link', { name: 'https://springfielddevelopers.example.test' });
	const text = await textBounds(link);
	expect.soft(text.left).toBeGreaterThanOrEqual(0);
	expect.soft(text.right).toBeLessThanOrEqual(320);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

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
		const label = main.locator('label').filter({ hasText: name });
		await expect(label).toBeInViewport({ ratio: 1 });
		await expect(label).toHaveCSS('outline-style', 'solid');
		await expect(label).toHaveCSS('outline-width', '2px');
		const indicator = label.getByText(name, { exact: true });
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

test('company artwork stops before the heading and Visit Site link', async ({ page }) => {
	await page.goto('/piper/');
	const header = page.getByRole('main').locator('header');
	const logo = header.getByRole('img', { name: 'Pied Piper' });
	await logo.evaluate((img: HTMLImageElement) => img.decode());
	for (const width of [320, 769]) {
		await page.setViewportSize({ width, height: 800 });
		const art = await header.evaluate((element) => {
			const panel = getComputedStyle(element, '::after');
			const rowTop =
				element.getBoundingClientRect().top + parseFloat(getComputedStyle(element).paddingTop);
			return {
				color: panel.backgroundColor,
				bottom: rowTop + parseFloat(panel.top) + parseFloat(panel.height)
			};
		});
		const image = await edges(logo);
		expect(image.left).toBeGreaterThanOrEqual(0);
		expect(image.right).toBeLessThanOrEqual(width);
		expect(art.color).toBe(navy);
		expect(art.bottom).toBeGreaterThan(image.top);
		const title = await textBounds(header.getByRole('heading'));
		const visit = await edges(header.getByRole('link', { name: 'Visit Site' }));
		expect(art.bottom).toBeLessThanOrEqual(title.top);
		expect(art.bottom).toBeLessThanOrEqual(visit.top);
	}
});

test('the About hero keeps a wrapped label on its button and text clear of circuitry', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/about/');
	await page.evaluate(() => document.fonts.ready);
	const hero = page.getByRole('main').locator('section');
	const link = hero.getByRole('link');
	const label = await textBounds(link);
	const button = await edges(link);
	expect(label.lines).toBeGreaterThan(1);
	expect(label.top).toBeGreaterThanOrEqual(button.top);
	expect(label.bottom).toBeLessThanOrEqual(button.bottom);
	expect(label.left).toBeGreaterThanOrEqual(button.left);
	expect(label.right).toBeLessThanOrEqual(button.right);

	for (const width of [768, 769]) {
		await page.setViewportSize({ width, height: 900 });
		const artLeft = await hero.evaluate((element) =>
			parseFloat(getComputedStyle(element).backgroundPositionX)
		);
		expect((await textBounds(hero.getByRole('heading'))).right).toBeLessThanOrEqual(artLeft);
		expect((await edges(link)).right).toBeLessThanOrEqual(artLeft);
	}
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
