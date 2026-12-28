<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Checkbox } from './index.ts';

	const { Story } = defineMeta({ component: Checkbox, render: template });
</script>

{#snippet template()}
	<form class="flex items-center gap-2 p-4" aria-label="Skills">
		<Checkbox id="html" name="skill" value="html" checked />
		<label for="html">HTML</label>
		<Checkbox id="css" name="skill" value="css" />
		<label for="css">CSS</label>
	</form>
{/snippet}

<Story
	name="Repeated form values"
	play={async ({ canvas, userEvent }) => {
		const html = canvas.getByRole('checkbox', { name: 'HTML' });
		const css = canvas.getByRole('checkbox', { name: 'CSS' });
		const form = canvas.getByRole<HTMLFormElement>('form', { name: 'Skills' });

		await expect(html).toBeChecked();
		await expect(css).not.toBeChecked();

		await userEvent.click(canvas.getByText('CSS'));
		await expect(css).toBeChecked();
		await expect(new FormData(form).getAll('skill')).toEqual(['html', 'css']);

		html.focus();
		await userEvent.keyboard(' ');
		await expect(html).not.toBeChecked();
		await expect(new FormData(form).getAll('skill')).toEqual(['css']);
	}}
/>
