<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { checkFocus, checkHover } from '../../../../../tests/storybook/hover-contrast.ts';
	import { Checkbox } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Checkbox', component: Checkbox });
	const sky = 'rgb(53, 118, 170)';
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

		for (const checkbox of [javascript, linux]) {
			await checkHover(checkbox, async (hovered) => {
				await expect(checkbox.querySelector('rect')).toHaveStyle({
					stroke: sky,
					strokeWidth: '2px'
				});
				const mark = checkbox.querySelector('polygon');
				if (checkbox === javascript) {
					await expect(mark).toHaveStyle({ fill: sky });
				} else {
					await expect(mark).toBeNull();
				}
				await expect(getComputedStyle(checkbox, '::before').opacity).toBe(hovered ? '1' : '0');
			});
		}

		await userEvent.click(canvas.getByText('Linux'));
		await expect(linux).toBeChecked();
		await expect(new FormData(form).getAll('skill')).toEqual(['javascript', 'linux']);

		javascript.focus();
		await checkFocus(javascript);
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

<Story
	name="Mixed selection"
	args={{ indeterminate: true, checked: false, disabled: false }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('checkbox')).toBePartiallyChecked();
		await expect(canvas.getByText('\uf068')).toHaveStyle({ color: sky });
	}}
>
	{#snippet template(args)}
		<div class="flex items-start p-6 text-black">
			<Checkbox {...args} id="skills" />
			<label for="skills" class="cursor-pointer pl-[10px]">Skills</label>
		</div>
	{/snippet}
</Story>
