import { test, expect } from '../integration/fixtures.ts';

test('filtering the directory keeps the referral and the results on reload', async ({ page }) => {
	await page.goto('/team/?ref=club');
	const members = page.getByRole('main').getByRole('term');
	const skills = page.getByRole('navigation', { name: 'Directory skills' });
	const removeGo = skills.getByRole('link', { name: 'Remove Go' });
	await expect(members).toHaveText(['Robin Reed', 'Casey Lane']);

	await skills.getByRole('link', { name: 'Go', exact: true }).click();
	await expect(page).toHaveURL('/team/?ref=club&skills=7');
	await expect(removeGo).toBeVisible();
	await expect(members).toHaveText(['Robin Reed']);

	await page.reload();
	await expect(removeGo).toBeVisible();
	await expect(members).toHaveText(['Robin Reed']);
});
