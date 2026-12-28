<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Field, FieldError, FieldGroup, FieldLabel } from './index.ts';

	const { Story } = defineMeta({
		title: 'UI/Field',
		component: Field,
		render: template,
		args: {
			passwordError:
				'You know the drill.. Password must contain at least one upper and lowercase letter, a numeric digit, a special character, and be at least 8 characters long.'
		}
	});
</script>

{#snippet template({ passwordError }: { passwordError: string })}
	<div class="p-6">
		<FieldGroup class="max-w-[675px]">
			<Field data-invalid="true">
				<FieldLabel for="Username">Username</FieldLabel>
				<Input
					id="Username"
					value="richard.hendricks"
					required
					aria-invalid="true"
					aria-describedby="Username-error"
				/>
				<FieldError id="Username-error" aria-live="polite">
					Only alpha numeric characters allowed.
				</FieldError>
			</Field>
			<Field data-invalid={!!passwordError}>
				<FieldLabel for="Password">Password</FieldLabel>
				<Input
					id="Password"
					type="password"
					value="piper"
					required
					aria-invalid={!!passwordError}
					aria-describedby="Password-error"
				/>
				<FieldError id="Password-error" aria-live="polite">{passwordError}</FieldError>
			</Field>
		</FieldGroup>
	</div>
{/snippet}

<Story
	name="Registration errors"
	play={async ({ canvas, userEvent }) => {
		const username = canvas.getByRole('textbox', { name: 'Username' });
		await userEvent.click(canvas.getByText('Username'));
		await expect(username).toHaveFocus();
		await expect(username).toHaveAccessibleDescription('Only alpha numeric characters allowed.');
	}}
/>
