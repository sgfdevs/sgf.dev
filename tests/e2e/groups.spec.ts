import { test, expect } from '../integration/fixtures.ts';

test('group leader portraits open the published profile from the list and the Leaders tab', async ({
	page
}) => {
	await page.route('https://www.youtube.com/**', (route) => route.abort());
	const profile = '/community/people/Robin7?lang=en';
	const name = page.getByRole('heading', { name: 'Robin Reed' });

	await page.goto('/clubs/');
	await expect(page.getByText('Sam B.')).toBeVisible();
	await expect(page.getByRole('link', { name: /Sam/ })).toHaveCount(0);
	const portrait = page.getByRole('link', { name: /Robin R\./ });
	await portrait.getByRole('img', { name: 'Robin Reed' }).click();
	await expect(page).toHaveURL(profile);
	await expect(name).toBeVisible();

	await page.goBack();
	await page.getByRole('link', { name: 'Group Details' }).click();
	const leaders = page.getByText('Leaders 2');
	await leaders.click();
	await expect(leaders).toHaveCSS('text-decoration-line', 'underline');
	await expect(leaders).toHaveCSS('text-decoration-style', 'solid');
	const underlineGap = await leaders.evaluate((tab) => {
		const range = document.createRange();
		range.selectNodeContents(tab);
		const [label, count] = range.getClientRects();
		return count.left - label.right;
	});
	expect(underlineGap).toBe(0);

	await expect(page.getByText('Sam Bell')).toBeVisible();
	await expect(page.getByRole('link', { name: /Sam/ })).toHaveCount(0);
	const leader = page.getByRole('link', { name: /Robin Reed.*Profile/ });
	await expect(leader).toHaveAttribute('href', profile);
	await leader.press('Enter');
	await expect(page).toHaveURL(profile);
	await expect(name).toBeVisible();
});
