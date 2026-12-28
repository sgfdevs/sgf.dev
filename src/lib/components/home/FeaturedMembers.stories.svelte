<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, waitFor } from 'storybook/test';
	import type { FeaturedMembersData } from '#lib/server/pages/directory.ts';
	import { members } from '../../../../tests/fixtures/storybook/members.ts';
	import {
		checkContrast,
		checkFocus,
		checkHover,
		withReducedMotion
	} from '../../../../tests/storybook/hover-contrast.ts';
	import FeaturedMembers from './FeaturedMembers.svelte';

	const navy = 'rgb(21, 53, 87)';

	function arrowGradient(angle: number) {
		return `linear-gradient(${angle}deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 70%, rgba(255, 255, 255, 0.5) 100%)`;
	}

	async function checkArrowFocus(button: HTMLElement, angle: number) {
		await expect(button).toHaveFocus();
		const style = getComputedStyle(button);
		await expect(style.backgroundImage).toBe(arrowGradient(angle));
		await expect(style.outline).toBe(`2px solid ${navy}`);
		await expect(style.outlineOffset).toBe('-4px');
	}

	async function checkArrow(button: HTMLElement, icon: HTMLElement, angle: number) {
		await checkHover(button, async (hovered) => {
			await expect(getComputedStyle(button).backgroundImage).toBe(arrowGradient(angle));
			await expect(icon).toHaveStyle({ color: navy });
			const ring = getComputedStyle(button, '::before');
			await expect(ring.opacity).toBe(hovered ? '1' : '0');
			await expect(ring.outline).toBe(`1px solid ${navy}`);
		});
	}

	const featured: FeaturedMembersData = {
		members,
		total: members.length,
		directoryUrl: '#directory'
	};

	const { Story } = defineMeta({
		title: 'Site/Featured members',
		component: FeaturedMembers,
		args: { featured }
	});
</script>

<Story
	name="Scroll right and back"
	play={async ({ canvas, canvasElement, userEvent }) => {
		const carousel = canvas.getByRole('region', { name: 'Professional Directory' });
		const right = canvas.getByRole('button', { name: 'Scroll right' });
		const left = canvas.getByRole('button', { name: 'Scroll left' });
		const slides = canvas.getAllByRole('group');
		const [intro, firstMember] = slides;
		const last = slides[slides.length - 1];
		const start = location.href;

		await Promise.all(Array.from(canvasElement.querySelectorAll('img'), (image) => image.decode()));
		await document.fonts.ready;
		await waitFor(() => expect(right).toHaveAttribute('aria-disabled', 'false'));

		const bounds = carousel.getBoundingClientRect();
		const initial = intro.getBoundingClientRect().left;
		const snapEnd = bounds.right - 50;
		await expect(initial).toBeCloseTo(bounds.left + 50);
		await expect(
			firstMember.getBoundingClientRect().left - intro.getBoundingClientRect().right
		).toBeCloseTo(30);
		await expect(last.getBoundingClientRect().right).toBeGreaterThan(bounds.right);
		await expect(left).toHaveAttribute('aria-disabled', 'true');
		await expect(left).toHaveAttribute('tabindex', '-1');
		await expect(left).toHaveStyle({ pointerEvents: 'none' });

		const explore = canvas.getByRole('link', { name: 'Explore' });

		async function checkExplore(hovered: boolean) {
			const style = getComputedStyle(explore);
			await checkContrast(explore);
			await expect(style.borderTopColor).toBe(hovered ? style.backgroundColor : style.color);
		}

		await withReducedMotion(() => checkHover(explore, checkExplore));
		await checkArrow(right, canvas.getByText('\uf054'), 270);

		await userEvent.tab();
		await checkArrowFocus(right, 270);
		await userEvent.click(right);
		await waitFor(() => expect(firstMember.getBoundingClientRect().left).toBeCloseTo(initial, 0));
		const moved = intro.getBoundingClientRect().left;
		await expect(initial - moved).toBeCloseTo(intro.getBoundingClientRect().width + 30, 0);
		await expect(left).toHaveAttribute('aria-disabled', 'false');
		await expect(location.href).toBe(start);

		await checkArrow(left, canvas.getByText('\uf053'), 90);
		await userEvent.tab({ shift: true });
		await checkArrowFocus(left, 90);
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(intro.getBoundingClientRect().left).toBeCloseTo(initial, 0));
		await expect(intro.getBoundingClientRect().left).toBeGreaterThan(moved);
		await expect(left).toHaveAttribute('aria-disabled', 'true');
		await expect(left).toHaveStyle({ pointerEvents: 'none' });
		await expect(left).toHaveFocus();
		await expect(location.href).toBe(start);

		const vertical = new WheelEvent('wheel', { deltaX: 3, deltaY: 80, cancelable: true });
		carousel.dispatchEvent(vertical);
		await expect(vertical.defaultPrevented).toBe(false);

		for (const deltaX of [70, 50, 30, 10, 5]) {
			carousel.dispatchEvent(new WheelEvent('wheel', { deltaX, cancelable: true }));
		}
		await waitFor(() => expect(firstMember.getBoundingClientRect().left).toBeCloseTo(initial, 0));

		await userEvent.keyboard(`{ArrowRight>${slides.length}/}`);
		await waitFor(() => expect(last.getBoundingClientRect().right).toBeCloseTo(snapEnd, 0), {
			timeout: 2000
		});
		await expect(right).toHaveAttribute('aria-disabled', 'true');
		await expect(right).toHaveAttribute('tabindex', '-1');
		await expect(right).toHaveStyle({ pointerEvents: 'none' });
		await expect(left).toHaveAttribute('aria-disabled', 'false');

		await userEvent.tab();
		await checkFocus(explore);
		await waitFor(() => expect(intro.getBoundingClientRect().left).toBeCloseTo(initial, 0));
		await expect(location.href).toBe(start);
	}}
/>
