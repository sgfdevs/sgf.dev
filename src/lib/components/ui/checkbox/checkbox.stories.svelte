<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Checkbox } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Checkbox', component: Checkbox });
</script>

<Story
	name="Repeated form values"
	asChild
	play={async ({ canvas, userEvent }) => {
		const javascript = canvas.getByRole('checkbox', { name: 'JavaScript' });
		const linux = canvas.getByRole('checkbox', { name: 'Linux' });
		const form = canvas.getByRole<HTMLFormElement>('form', { name: 'Skills' });

		await expect(javascript).toBeChecked();
		await expect(linux).not.toBeChecked();

		await userEvent.click(canvas.getByText('Linux'));
		await expect(linux).toBeChecked();
		await expect(new FormData(form).getAll('skill')).toEqual(['javascript', 'linux']);

		javascript.focus();
		await userEvent.keyboard(' ');
		await expect(javascript).not.toBeChecked();
		await expect(new FormData(form).getAll('skill')).toEqual(['linux']);
	}}
>
	<form class="flex flex-wrap gap-[18px] p-6 text-black" aria-label="Skills">
		<div class="flex items-start">
			<Checkbox id="javascript" name="skill" value="javascript" checked />
			<label for="javascript" class="cursor-pointer pl-[10px]">JavaScript</label>
		</div>
		<div class="flex items-start">
			<Checkbox id="linux" name="skill" value="linux" />
			<label for="linux" class="cursor-pointer pl-[10px]">Linux</label>
		</div>
		<div class="flex items-start">
			<Checkbox id="design" name="skill" value="design" checked disabled />
			<label for="design" class="pl-[10px]">Design</label>
		</div>
	</form>
</Story>

<Story name="Mixed selection" args={{ indeterminate: true, checked: false, disabled: false }}>
	{#snippet template(args)}
		<div class="flex items-start p-6 text-black">
			<Checkbox {...args} id="skills" />
			<label for="skills" class="cursor-pointer pl-[10px]">Skills</label>
		</div>
	{/snippet}
</Story>
