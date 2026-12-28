<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Switch } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Switch', component: Switch });
</script>

<Story
	name="Profile availability"
	asChild
	play={async ({ canvas, userEvent }) => {
		const form = canvas.getByRole<HTMLFormElement>('form', { name: 'Availability' });
		const hire = canvas.getByRole('switch', { name: 'Available For Hire' });

		await expect(new FormData(form).has('AvailableForHire')).toBe(false);
		hire.focus();
		await userEvent.keyboard(' ');
		await expect(new FormData(form).get('AvailableForHire')).toBe('true');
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
