<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import {
		checkButton,
		checkContrast,
		checkFocus,
		checkHover,
		checkUnderline
	} from '../../../../tests/storybook/hover-contrast.ts';
	import { expect } from 'storybook/test';
	import piedPiper from '../../../../tests/fixtures/storybook/pied-piper.svg?url';
	import Sponsors from './Sponsors.svelte';

	const { Story } = defineMeta({
		title: 'Site/Sponsors',
		component: Sponsors,
		args: {
			sponsorshipUrl: '#sponsorship',
			sponsors: [
				{
					name: 'Pied Piper',
					href: '#pied-piper',
					image: piedPiper,
					founding: true,
					website: { href: 'https://piedpiper.example.test/', label: 'piedpiper.example.test' }
				}
			]
		}
	});
</script>

<Story
	name="Founding sponsor"
	play={async ({ canvas, userEvent }) => {
		const company = canvas.getByRole('link', { name: 'Founding Sponsor Pied Piper' });
		const website = canvas.getByRole('link', { name: 'piedpiper.example.test opens in a new tab' });
		const sponsor = canvas.getByRole('link', { name: 'Become a Sponsor' });

		const name = canvas.getByText('Pied Piper');
		const domain = canvas.getByText('piedpiper.example.test');
		const external = canvas.getByText('\uf35d');
		const divider = '1px solid rgb(230, 230, 230)';
		const sky = 'rgb(53, 118, 170)';

		await expect(company).toHaveAttribute('href', '#pied-piper');
		await expect(website).toHaveAttribute('href', 'https://piedpiper.example.test/');
		const card = getComputedStyle(company.parentElement!);
		await expect(card.border).toBe(divider);
		await expect(card.backgroundColor).toBe('rgb(255, 255, 255)');
		await expect(getComputedStyle(website).borderTop).toBe(divider);

		await checkButton(sponsor);
		await checkHover(website, async (hovered) => {
			await expect(website).toHaveStyle({ backgroundColor: 'rgb(245, 247, 247)' });
			await expect(domain).toHaveStyle({ color: sky });
			await expect(external).toHaveStyle({ color: sky });
			await checkUnderline(domain, hovered);
		});

		await checkHover(company, async (hovered) => {
			await checkUnderline(name, hovered);
			if (hovered) {
				await expect(name).toHaveStyle({ color: sky });
			}
			await checkContrast(canvas.getByText('Founding Sponsor'));
		});

		sponsor.focus();
		await userEvent.tab();
		const darkSection = canvas.getByRole('img', { name: 'Sponsors' });
		await checkFocus(company, darkSection);
		await expect(name).toHaveStyle({ backgroundSize: '100% 2px' });

		await userEvent.tab();
		await checkFocus(website);
		await expect(domain).toHaveStyle({ backgroundSize: '100% 2px' });
	}}
/>
