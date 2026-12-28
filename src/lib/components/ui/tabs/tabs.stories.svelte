<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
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

<Story name="Member profile">
	{#snippet template({ orientation })}
		<div class="editorial p-6">
			<Tabs.Root value="about" {orientation}>
				<Tabs.List aria-label="Member profile">
					<Tabs.Trigger value="about">About</Tabs.Trigger>
					<Tabs.Trigger value="archive">
						Archive <span class="ml-[0.2rem] font-normal">0</span>
					</Tabs.Trigger>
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
