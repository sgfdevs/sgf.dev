<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Button } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Button', component: Button });
</script>

<Story
	name="Call to action"
	args={{ variant: 'solid', size: 'default', disabled: false }}
	argTypes={{
		variant: { control: 'select', options: ['solid', 'outline'] },
		size: { control: 'select', options: ['default', 'sm', 'lg', 'wide'] }
	}}
>
	{#snippet template(args)}
		<div class="p-6">
			<Button {...args} href="#group">Group Details</Button>
		</div>
	{/snippet}
</Story>

<Story
	name="Variants and sizes"
	asChild
	play={async ({ canvas, userEvent }) => {
		const profile = canvas.getByRole('link', { name: 'Profile' });
		const save = canvas.getByRole('button', { name: 'Save' });
		const join = canvas.getByRole('link', { name: 'Join Us' });

		await expect(profile).toHaveAttribute('href', '#profile');
		await expect(save).toHaveAttribute('type', 'submit');
		await expect(save).toBeDisabled();

		profile.focus();
		await userEvent.tab();
		await expect(join).toHaveFocus();
	}}
>
	<div class="flex flex-wrap items-center gap-4 p-6">
		<Button href="#site">Visit Site</Button>
		<Button href="#profile" variant="outline" size="sm">Profile</Button>
		<Button type="submit" size="lg" disabled>Save</Button>
	</div>
	<div class="buttons-on-navy flex flex-wrap gap-4 bg-navy p-6">
		<Button href="#register" variant="outline">Join Us</Button>
		<Button href="#register" size="wide">Join Today</Button>
	</div>
	<div class="button-accent-navy">
		<div class="bg-[#f5f7f7] p-6">
			<Button href="#sponsor" variant="outline">Become a Sponsor</Button>
		</div>
		<div class="bg-sky-blue p-6">
			<Button href="#read">Read</Button>
		</div>
	</div>
</Story>
