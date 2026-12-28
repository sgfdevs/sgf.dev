<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, waitFor, within } from 'storybook/test';
	import { checkFocus, checkSweep } from '../../../../tests/storybook/hover-contrast.ts';
	import ChallengeHelp from './ChallengeHelp.svelte';

	const { Story } = defineMeta({ title: 'Site/Registration help', component: ChallengeHelp });
</script>

<Story
	name="Null check"
	asChild
	play={async ({ canvas, userEvent }) => {
		const help = canvas.getByRole('button', { name: 'Need Help?' });
		await expect(help).toHaveAttribute('type', 'button');
		await checkSweep(help, help);
		await userEvent.tab();
		await checkFocus(help);
		await userEvent.keyboard('{Enter}');

		const dialog = await within(document.body).findByRole('dialog', { name: 'The answer is SGF' });
		await expect(dialog).toHaveAccessibleDescription(/crack down on spam submissions/);
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(dialog).not.toBeVisible());
		await expect(help).toHaveFocus();
	}}
>
	<div class="p-6">
		<ChallengeHelp />
	</div>
</Story>
