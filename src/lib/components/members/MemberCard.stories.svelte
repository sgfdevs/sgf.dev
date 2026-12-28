<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import type { ComponentProps } from 'svelte';
	import hackerHostel from '../../../../tests/fixtures/storybook/hacker-hostel.svg?url';
	import { richard } from '../../../../tests/fixtures/storybook/members.ts';
	import MemberCard from './MemberCard.svelte';

	const { Story } = defineMeta({
		title: 'Site/Member card',
		component: MemberCard,
		render: template,
		args: { featured: false }
	});
</script>

{#snippet template(args: ComponentProps<typeof MemberCard>)}
	<section class="max-w-sm p-6">
		<MemberCard {...args} />
	</section>
{/snippet}

<Story
	name="Portrait and member tag"
	parameters={{
		a11y: { config: { rules: [{ id: 'color-contrast', selector: ':not(figcaption > div)' }] } }
	}}
	args={{ member: richard }}
/>

<Story
	name="Wide logo without a profile link"
	args={{
		member: {
			name: 'Hacker Hostel',
			location: 'Palo Alto, CA',
			image: hackerHostel,
			tags: [],
			href: undefined
		}
	}}
/>
