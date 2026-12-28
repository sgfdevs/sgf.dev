<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { page } from '$app/state';
	import {
		checkButton,
		checkContrast,
		checkFocus,
		checkHover,
		withReducedMotion
	} from '../../../../tests/storybook/hover-contrast.ts';
	import Directory from './Directory.svelte';

	const { Story } = defineMeta({
		title: 'Site/Directory',
		component: Directory,
		beforeEach() {
			page.url = new URL('?skills=1', location.origin);
		},
		args: {
			directory: {
				members: [],
				total: 0,
				registerUrl: '#register',
				filters: [
					{ id: 1, name: 'Go' },
					{ id: 2, name: 'C#' }
				]
			}
		}
	});
</script>

<Story
	name="Selected and available skills"
	play={async ({ canvas, userEvent }) => {
		const selected = canvas.getByRole('link', { name: 'Remove Go' });
		const available = canvas.getByRole('link', { name: 'C#' });
		const icon = canvas.getByText('\uf00d');

		async function checkSelection(outlined: boolean) {
			const style = getComputedStyle(selected);
			await checkContrast(selected);
			await expect(icon).toHaveStyle({ color: style.color });
			await expect(style.borderTopColor).toBe(outlined ? style.color : style.backgroundColor);
		}

		await checkButton(available);
		await withReducedMotion(() => checkHover(selected, checkSelection));

		canvas.getByRole('link', { name: 'Join Us' }).focus();
		await userEvent.tab();
		await checkFocus(selected);
		await checkSelection(true);

		if (import.meta.env['VITEST_STORYBOOK'] !== undefined) {
			const { userEvent: browser } = await import('vitest/browser');
			await browser.pointer({ target: selected, keys: '[MouseLeft>]' });
			try {
				await expect(selected.matches(':active')).toBe(true);
				await withReducedMotion(() => checkSelection(true));
			} finally {
				await browser.pointer('[/MouseLeft]');
			}
		}
	}}
/>
