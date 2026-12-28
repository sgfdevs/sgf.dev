<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import type { ComponentProps } from 'svelte';
	import hackerHostel from '../../../../tests/fixtures/storybook/hacker-hostel.svg?url';
	import { richard } from '../../../../tests/fixtures/storybook/members.ts';
	import { checkButton, checkFocus } from '../../../../tests/storybook/hover-contrast.ts';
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
	args={{ member: richard }}
	play={async ({ canvas, userEvent }) => {
		const card = canvas.getByRole('link');
		await expect(canvas.getByText('Mentor')).toHaveStyle({
			color: 'rgb(255, 255, 255)',
			backgroundColor: 'rgb(53, 118, 170)'
		});
		await checkButton(card, canvas.getByText('Profile'));
		await userEvent.tab();
		await checkFocus(card);
	}}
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
