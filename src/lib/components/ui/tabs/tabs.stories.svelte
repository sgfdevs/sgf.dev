<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { checkFocus, checkSweep } from '../../../../../tests/storybook/hover-contrast.ts';
	import * as Tabs from './index.ts';

	const { Story } = defineMeta({
		title: 'UI/Tabs',
		component: Tabs.Root,
		args: { orientation: 'horizontal' },
		argTypes: {
			orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] }
		}
	});
</script>

<Story
	name="Member profile"
	play={async ({ args, canvas, userEvent }) => {
		const about = canvas.getByRole('tab', { name: 'About' });
		const archive = canvas.getByRole('tab', { name: 'Archive 0' });
		const aboutLabel = canvas.getByText('About');
		const archiveLabel = within(archive).getByText('Archive');

		const selected = {
			textDecorationLine: 'underline',
			textDecorationThickness: '3px',
			textUnderlineOffset: '4px',
			textDecorationSkipInk: 'none'
		};
		await expect(aboutLabel).toHaveStyle(selected);
		await expect(archiveLabel).toHaveStyle({ textDecorationLine: 'none' });
		await checkSweep(about, aboutLabel);
		await checkSweep(archive, archiveLabel);

		await userEvent.tab();
		await checkFocus(about);
		await userEvent.keyboard(args.orientation === 'vertical' ? '{ArrowDown}' : '{ArrowRight}');
		await checkFocus(archive);
		await expect(archive).toHaveAttribute('aria-selected', 'true');
		await expect(archiveLabel).toHaveStyle(selected);
		await expect(aboutLabel).toHaveStyle({ textDecorationLine: 'none' });
	}}
>
	{#snippet template({ orientation })}
		<div class="editorial p-6">
			<Tabs.Root value="about" {orientation}>
				<Tabs.List aria-label="Member profile">
					<Tabs.Trigger value="about">About</Tabs.Trigger>
					<Tabs.Trigger value="archive">Archive<span class="tab-count">{' '}0</span></Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="about" class="flex-col">
					<h3>Biography</h3>
					<p>
						I started out building a music search app and ended up inventing middle-out compression.
					</p>
				</Tabs.Content>
				<Tabs.Content value="archive" class="flex-col">
					<h3>Archive</h3>
					<p>Member video archive feature is coming soon</p>
				</Tabs.Content>
			</Tabs.Root>
		</div>
	{/snippet}
</Story>
