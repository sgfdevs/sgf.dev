<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, waitFor } from 'storybook/test';
	import type { FeaturedMembersData } from '#lib/server/pages/directory.ts';
	import FeaturedMembers from './FeaturedMembers.svelte';

	const members = [
		{
			name: 'Morgan Reed',
			location: 'Nixa, MO',
			image: '/images/pipey.jpg',
			tags: ['Go'],
			href: undefined
		},
		...['Avery', 'Blair', 'Cameron', 'Drew', 'Ellis', 'Finley', 'Gray', 'Harper'].map((name) => ({
			name,
			location: 'Springfield, MO',
			image: '/images/members/blank.svg',
			tags: ['TypeScript', 'Svelte'],
			href: `/profiles/${name.toLowerCase()}/`
		}))
	];

	const featured: FeaturedMembersData = { members, total: members.length, directoryUrl: '/team/' };

	const { Story } = defineMeta({
		component: FeaturedMembers,
		args: { featured }
	});
</script>

<Story
	name="Scroll right and back"
	play={async ({ canvas, canvasElement, userEvent }) => {
		const right = canvas.getByRole('link', { name: 'Scroll right' });
		const left = canvas.getByRole('link', { name: 'Scroll left' });
		const start = location.href;

		await Promise.all(Array.from(canvasElement.querySelectorAll('img'), (image) => image.decode()));
		await document.fonts.ready;
		const row = canvas.getByText('Professional Directory').closest('div')?.parentElement;
		if (!row) {
			throw new Error('Missing directory row');
		}

		await waitFor(() => expect(row.scrollWidth).toBeGreaterThan(row.clientWidth));
		const initial = row.scrollLeft;
		await userEvent.click(right);
		await waitFor(async () => {
			await expect(row.scrollLeft).toBeGreaterThan(initial);
			await expect(row).toHaveStyle({ scrollSnapType: 'x mandatory' });
		});
		await expect(location.href).toBe(start);

		const moved = row.scrollLeft;
		await userEvent.tab({ shift: true });
		await expect(left).toHaveFocus();
		await userEvent.keyboard('{Enter}');
		await waitFor(async () => {
			await expect(row.scrollLeft).toBeLessThan(moved);
			await expect(row).toHaveStyle({ scrollSnapType: 'x mandatory' });
			if (row.scrollLeft === 0) {
				await expect(left).toHaveStyle({ pointerEvents: 'none' });
			}
		});
		await expect(left).toHaveFocus();
		await expect(location.href).toBe(start);
	}}
/>
