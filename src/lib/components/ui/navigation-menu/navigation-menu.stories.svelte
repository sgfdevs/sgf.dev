<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { links } from '../../../../../tests/fixtures/storybook/navigation.ts';
	import { expect } from 'storybook/test';
	import DesktopNavigation from '#lib/components/layout/DesktopNavigation.svelte';

	const { Story } = defineMeta({
		title: 'UI/Navigation Menu',
		component: DesktopNavigation,
		args: { links }
	});
</script>

<Story
	name="Main navigation"
	play={async ({ canvas, userEvent }) => {
		const about = canvas.getByRole('button', { name: 'About' });
		about.focus();
		await userEvent.keyboard('{Enter}{ArrowDown}');
		await expect(canvas.getByRole('link', { name: 'Springfield Devs' })).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		await expect(about).toHaveAttribute('aria-expanded', 'false');
		await expect(about).toHaveFocus();
	}}
>
	{#snippet template({ links })}
		<div class="px-[min(25%,120px)] py-6 [&_:focus-visible]:outline-offset-3">
			<DesktopNavigation {links} />
		</div>
	{/snippet}
</Story>
