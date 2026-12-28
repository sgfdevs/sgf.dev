import { test, expect } from '../integration/fixtures.ts';

test('group leader portraits open the published profile from the list and the Leaders tab', async ({
	page
}) => {
	await page.route('https://www.youtube.com/**', (route) => route.abort());
	await page.route('**/media/badge.svg', (route) =>
		route.fulfill({ path: 'tests/fixtures/storybook/pied-piper.svg' })
	);
	const profile = '/community/people/Robin7?lang=en';
	const name = page.getByRole('heading', { name: 'Robin Reed' });

	await page.goto('/clubs/');
	await expect(page.getByText('Sam B.')).toBeVisible();
	await expect(page.getByRole('link', { name: /Sam/ })).toHaveCount(0);
	const portrait = page.getByRole('link', { name: /Robin R\./ });
	await portrait.getByRole('img', { name: 'Robin Reed' }).click();
	await expect(page).toHaveURL(profile);
	await expect(name).toBeVisible();

	const href = 'local/?day=today#agenda';
	await expect(page.getByRole('link', { name: href, exact: true })).toHaveAttribute('href', href);

	await page.goBack();
	await page.getByRole('link', { name: 'Group Details' }).click();
	await page.getByText('Leaders 2').click();
	await expect(page.getByText('Sam Bell')).toBeVisible();
	await expect(page.getByRole('link', { name: /Sam/ })).toHaveCount(0);
	const leader = page.getByRole('link', { name: /Robin Reed.*Profile/ });
	await expect(leader).toHaveAttribute('href', profile);
	await leader.press('Enter');
	await expect(page).toHaveURL(profile);
	await expect(name).toBeVisible();
});
