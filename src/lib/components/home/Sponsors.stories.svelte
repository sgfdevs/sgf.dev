<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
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
