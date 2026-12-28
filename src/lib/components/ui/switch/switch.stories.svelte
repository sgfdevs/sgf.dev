<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { checkFocus, checkHover } from '../../../../../tests/storybook/hover-contrast.ts';
	import { Switch } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Switch', component: Switch });
</script>

<Story
	name="Profile availability"
	asChild
	play={async ({ canvas, userEvent }) => {
		const form = canvas.getByRole<HTMLFormElement>('form', { name: 'Availability' });
		const hire = canvas.getByRole('switch', { name: 'Available For Hire' });

		const thumb = hire.firstElementChild!;
		const off = thumb.getBoundingClientRect().left;
		const sky = 'rgb(53, 118, 170)';

		await expect(new FormData(form).has('AvailableForHire')).toBe(false);
		await checkHover(hire, async (hovered) => {
			await expect(hire).toHaveStyle({ backgroundColor: 'rgb(240, 240, 240)' });
			await expect(getComputedStyle(hire).boxShadow).toContain(sky);
			await expect(thumb).toHaveStyle({ backgroundColor: sky });
			await expect(getComputedStyle(hire, '::before').opacity).toBe(hovered ? '1' : '0');
		});

		await userEvent.tab();
		await checkFocus(hire);
		await userEvent.keyboard(' ');
		await expect(new FormData(form).get('AvailableForHire')).toBe('true');
		await userEvent.tab();
		await checkHover(hire, async (hovered) => {
			await expect(hire).toHaveStyle({ backgroundColor: sky });
			await expect(thumb).toHaveStyle({ backgroundColor: 'rgb(255, 255, 255)' });
			await expect(thumb.getBoundingClientRect().left).toBeGreaterThan(off);
			await expect(getComputedStyle(hire, '::before').opacity).toBe(hovered ? '1' : '0');
		});
	}}
>
	<form
		aria-label="Availability"
		class="grid justify-items-start gap-2 p-6 font-black tracking-[0.5px] text-black"
	>
		<div id="hire-label">Available For Hire</div>
		<Switch name="AvailableForHire" value="true" aria-labelledby="hire-label" />
		<div id="contract-label" class="mt-6">Available For Contract Work</div>
		<Switch name="AvailableForContractWork" value="true" aria-labelledby="contract-label" />
	</form>
</Story>

<Story
	name="Compact"
	args={{ size: 'sm', checked: false, disabled: true }}
	argTypes={{ size: { control: 'radio', options: ['default', 'sm'] } }}
>
	{#snippet template(args)}
		<div class="flex items-center gap-2 p-6">
			<Switch {...args} id="contract" />
			<label for="contract">Available For Contract Work</label>
		</div>
	{/snippet}
</Story>
