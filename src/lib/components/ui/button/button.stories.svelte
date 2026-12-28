<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Button } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Button', component: Button });
</script>

<Story
	name="Call to action"
	parameters={{
		a11y: {
			config: { rules: [{ id: 'color-contrast', selector: ':not(a.bg-sky-blue[href="#join"])' }] }
		}
	}}
	args={{ variant: 'default', size: 'wide', disabled: false }}
	argTypes={{
		variant: { control: 'select', options: ['default', 'outline', 'inverse', 'outline-black'] },
		size: { control: 'select', options: ['default', 'sm', 'lg', 'wide'] }
	}}
>
	{#snippet template(args)}
		<div class="p-6">
			<Button {...args} href="#join">Join Us</Button>
		</div>
	{/snippet}
</Story>

<Story
	name="Variants and sizes"
	asChild
	play={async ({ canvas }) => {
		const link = canvas.getByRole('link', { name: 'Profile' });
		const submit = canvas.getByRole('button', { name: 'Save' });

		await expect(link).toHaveAttribute('href', '#profile');
		await expect(submit).toHaveAttribute('type', 'submit');
		await expect(submit).toBeDisabled();
	}}
>
	<div id="profile" class="flex flex-wrap items-center gap-4 p-6">
		<Button href="#profile" variant="outline" size="sm">Profile</Button>
		<Button href="#directory" variant="inverse">Explore</Button>
		<Button href="#sponsorship" variant="outline-black">Become a Sponsor</Button>
		<Button type="submit" size="lg" disabled>Save</Button>
	</div>
</Story>
