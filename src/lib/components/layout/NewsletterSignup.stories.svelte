<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { checkButton } from '../../../../tests/storybook/hover-contrast.ts';
	import { expect, fn, spyOn, waitFor, within } from 'storybook/test';
	import { confirmation, signupError } from '#lib/newsletter.ts';
	import NewsletterSignup from './NewsletterSignup.svelte';

	const { Story } = defineMeta({
		title: 'Site/Newsletter signup',
		component: NewsletterSignup,
		render: template
	});

	function interceptSignup(submit: () => Promise<Response>) {
		const original = window.fetch;
		const endpoint = new URL('/api/newsletter/signup', location.origin);
		return spyOn(window, 'fetch').mockImplementation((input, init) => {
			if (input === endpoint.href && init?.method === 'POST') {
				return submit();
			}

			return original(input, init);
		});
	}
</script>

{#snippet template()}
	<div class="max-w-125 bg-card font-light text-body">
		<NewsletterSignup />
	</div>
{/snippet}

<Story
	name="Invalid address"
	play={async ({ canvas, userEvent }) => {
		const submit = fn(async () => Response.error());
		const intercept = interceptSignup(submit);
		try {
			const button = canvas.getByRole('button', { name: 'Sign Up' });
			await checkButton(button);
			await userEvent.type(canvas.getByRole('textbox', { name: 'Email' }), 'richard@');
			await userEvent.click(button);

			const dialog = await within(document.body).findByRole('dialog', { name: 'Whoops' });
			await expect(dialog).toHaveAccessibleDescription(signupError);
			await expect(submit).not.toHaveBeenCalled();

			const ok = within(dialog).getByRole('button', { name: 'OK' });
			await waitFor(() => expect(ok).toHaveFocus());
			await checkButton(ok);
			await userEvent.tab();
			await expect(ok).toHaveFocus();
			await userEvent.keyboard('{Enter}');
			await waitFor(() => expect(dialog).not.toBeVisible());
			await expect(button).toHaveFocus();
		} finally {
			intercept.mockRestore();
		}
	}}
/>

<Story
	name="Edit while pending"
	play={async ({ canvas, userEvent }) => {
		const response = Promise.withResolvers<Response>();
		const submit = fn(() => response.promise);
		const intercept = interceptSignup(submit);
		try {
			const email = canvas.getByRole('textbox', { name: 'Email' });
			const form = email.closest('form');
			const button = canvas.getByRole('button', { name: 'Sign Up' });
			await userEvent.type(email, 'richard@example.test');
			await userEvent.click(button);
			await expect(form).toHaveAttribute('aria-busy', 'true');

			const draft = 'dinesh@example.test';
			await userEvent.clear(email);
			await userEvent.type(email, draft);
			await userEvent.click(button);
			await expect(submit).toHaveBeenCalledTimes(1);

			response.resolve(new Response(null, { headers: { 'X-Newsletter-Accepted': 'true' } }));
			const dialog = await within(document.body).findByRole('dialog', { name: 'Check your email' });
			await expect(dialog).toHaveAccessibleDescription(confirmation);
			await expect(form).toHaveAttribute('aria-busy', 'false');
			await expect(email).toHaveValue(draft);
		} finally {
			intercept.mockRestore();
		}
	}}
/>
