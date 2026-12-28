<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Button } from './index.ts';

	const { Story } = defineMeta({ component: Button, render: template });
</script>

{#snippet template()}
	<form id="profile" class="flex items-center gap-4 p-4">
		<Button href="#profile" variant="outline" size="sm">Profile</Button>
		<Button type="submit" size="lg" disabled>Save</Button>
	</form>
{/snippet}

<Story
	name="Profile link and disabled submit"
	play={async ({ canvas }) => {
		const link = canvas.getByRole('link', { name: 'Profile' });
		const submit = canvas.getByRole('button', { name: 'Save' });

		await expect(link).toHaveAttribute('href', '#profile');
		await expect(submit).toHaveAttribute('type', 'submit');
		await expect(submit).toBeDisabled();
	}}
/>
