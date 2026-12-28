<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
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

		canvas.getByRole('link', { name: 'Become a Sponsor' }).focus();
		await userEvent.tab();
		await expect(company).toHaveFocus();
		await expect(canvas.getByText('Pied Piper')).toHaveStyle({ textDecorationLine: 'underline' });

		await userEvent.tab();
		await expect(website).toHaveFocus();
		await expect(canvas.getByText('piedpiper.example.test')).toHaveStyle({
			textDecorationLine: 'underline'
		});
	}}
	parameters={{
		a11y: {
			config: {
				rules: [
					{
						id: 'color-contrast',
						selector: ':not(figcaption):not(dd > a[href="https://piedpiper.example.test/"])'
					}
				]
			}
		}
	}}
/>
