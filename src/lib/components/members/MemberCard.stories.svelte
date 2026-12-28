<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import type { ComponentProps } from 'svelte';
	import hackerHostel from '../../../../tests/fixtures/storybook/hacker-hostel.svg?url';
	import { richard } from '../../../../tests/fixtures/storybook/members.ts';
	import { checkButton } from '../../../../tests/storybook/hover-contrast.ts';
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

		const profile = canvas.getByText('Profile').closest<HTMLElement>('.button-outline');
		if (!profile) {
			throw new Error('Expected an outlined Profile button');
		}
		await checkButton(card, profile);

		if (import.meta.env['VITEST_STORYBOOK'] === undefined) {
			await userEvent.tab();
		} else {
			const { userEvent: browser } = await import('vitest/browser');
			await browser.keyboard('{Tab}');
		}
		await expect(card).toHaveFocus();
		await expect(card.matches(':focus-visible')).toBe(true);

		const ring = getComputedStyle(card, '::after');
		await expect(ring.content).not.toBe('none');
		await expect(ring.inset).toBe('0px');
		await expect(ring.outline).toBe('2px solid rgb(21, 53, 87)');
		await expect(ring.outlineOffset).toBe('-3px');
		await expect(ring.border).toBe('5px solid rgb(255, 255, 255)');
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
