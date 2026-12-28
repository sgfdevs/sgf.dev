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
	await page.getByRole('img', { name: 'Robin Reed' }).click();
	await expect(page).toHaveURL(profile);
	await expect(name).toBeVisible();

	await page.goBack();
	await page.getByRole('link', { name: 'Group Details' }).click();
	await page.getByText('Leaders 2').click();
	await expect(page.getByText('Sam Bell')).toBeVisible();
	await expect(page.getByRole('link', { name: /Sam/ })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Profile', exact: true })).toHaveAttribute(
		'href',
		profile
	);
	await page.getByRole('link', { name: /Robin Reed/ }).press('Enter');
	await expect(page).toHaveURL(profile);
	await expect(name).toBeVisible();
});
