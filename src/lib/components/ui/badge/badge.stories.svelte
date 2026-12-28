<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { checkButton, checkFocus } from '../../../../../tests/storybook/hover-contrast.ts';
	import { expect } from 'storybook/test';
	import { Badge } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Badge', component: Badge });
</script>

<Story
	name="Linked and static skills"
	asChild
	play={async ({ canvas, userEvent }) => {
		const link = canvas.getByRole('link');
		await expect(link).toHaveAccessibleName('C#');
		await checkButton(link);
		await userEvent.tab();
		await checkFocus(link);
		await expect(canvas.getByText('Design')).not.toHaveAttribute('href');
		await expect(canvas.getByText('Go')).not.toHaveAttribute('href');
	}}
>
	<div class="flex flex-wrap gap-2 p-6">
		<Badge href="#csharp">C#</Badge>
		<Badge variant="outline">Design</Badge>
		<Badge>Go</Badge>
	</div>
</Story>
