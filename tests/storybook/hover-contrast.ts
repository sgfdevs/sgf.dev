import { expect } from 'storybook/test';

function luminance(color: string) {
	const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
	if (!rgb) {
		throw new Error(`Expected an opaque RGB color, got ${color}`);
	}

	const [red, green, blue] = rgb.slice(1).map((channel) => {
		const value = Number(channel) / 255;
		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string) {
	const text = luminance(foreground);
	const backdrop = luminance(background);
	return (Math.max(text, backdrop) + 0.05) / (Math.min(text, backdrop) + 0.05);
}

function background(element: HTMLElement) {
	let surface = element;
	while (
		surface.parentElement &&
		getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)'
	) {
		surface = surface.parentElement;
	}
	return getComputedStyle(surface).backgroundColor;
}

export async function checkContrast(label: HTMLElement, minimum = 4.5) {
	const color = getComputedStyle(label).color;
	const backdrop = background(label);
	const message = `${label.innerText} contrast: ${color} on ${backdrop}`;
	await expect(contrastRatio(color, backdrop), message).toBeGreaterThanOrEqual(minimum);
}

export async function checkFocus(control: HTMLElement, outside = control.parentElement ?? control) {
	await expect(control).toHaveFocus();
	const style = getComputedStyle(control);
	await expect(style.outlineStyle).toBe('solid');
	await expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
	const inset = parseFloat(style.outlineOffset) < 0;
	const backdrop = background(inset ? control : outside);
	await expect(contrastRatio(style.outlineColor, backdrop)).toBeGreaterThanOrEqual(3);
}

async function settle(target: HTMLElement) {
	await Promise.all(target.getAnimations({ subtree: true }).map((animation) => animation.finished));
}

export async function checkHover(target: HTMLElement, check: (hovered: boolean) => Promise<void>) {
	// Storybook's synthetic pointer events do not activate CSS :hover.
	if (import.meta.env['VITEST_STORYBOOK'] === undefined) {
		return;
	}

	const { userEvent } = await import('vitest/browser');
	await document.fonts.ready;
	await settle(target);
	await expect(target.matches(':hover')).toBe(false);
	await check(false);
	await userEvent.hover(target);
	try {
		await settle(target);
		await expect(target.matches(':hover')).toBe(true);
		await check(true);
	} finally {
		await userEvent.pointer({ coords: { x: 1, y: 1 } });
		await settle(target);
		await expect(target.matches(':hover')).toBe(false);
	}
}

// Axe can't measure text painted by a gradient. Reduced motion exposes the native button colors.
export async function withReducedMotion(check: () => Promise<void>) {
	if (import.meta.env['VITEST_STORYBOOK'] === undefined) {
		return check();
	}

	const { commands } = await import('vitest/browser');
	await commands.setReducedMotion('reduce');
	try {
		await check();
	} finally {
		await commands.setReducedMotion(null);
	}
}

export async function checkButton(target: HTMLElement, button = target) {
	await withReducedMotion(() => checkNativeButton(target, button));
}

async function checkNativeButton(target: HTMLElement, button: HTMLElement) {
	const restingColor = getComputedStyle(button).color;
	await checkHover(target, async (hovered) => {
		const { default: axe } = await import('axe-core');
		const label = `${button.innerText} ${hovered ? 'on hover' : 'at rest'}`;
		const style = getComputedStyle(button);
		if (hovered) {
			await expect(style.color, label).not.toBe(restingColor);
			await expect(style.transitionDuration, label).toBe('0s');
		}
		if (style.backgroundColor === 'rgba(0, 0, 0, 0)') {
			await expect(style.borderTopColor, label).toBe(style.color);
		}

		const result = await axe.run(target, { runOnly: ['color-contrast'] });
		const issues = [...result.violations, ...result.incomplete].flatMap((rule) =>
			rule.nodes.map((node) => node.failureSummary)
		);
		await expect(issues, label).toEqual([]);
		await expect(result.passes, label).not.toHaveLength(0);
	});
}

// Axe can't distinguish the gradient underline from the label's background.
export async function checkUnderline(label: HTMLElement, visible: boolean) {
	await checkContrast(label);
	const style = getComputedStyle(label);
	const ink = `linear-gradient(${style.color}, ${style.color})`;
	await expect(style.backgroundImage.startsWith(ink), label.innerText).toBe(true);
	const [width] = style.backgroundSize.split(', ');
	await expect(width, label.innerText).toBe(visible ? '100% 2px' : '0% 2px');
}

export async function checkSweep(target: HTMLElement, label: HTMLElement, icon?: HTMLElement) {
	await checkHover(target, async (hovered) => {
		await checkUnderline(label, hovered || target.matches(':focus-visible'));
		if (icon) {
			await checkContrast(icon, 3);
		}
	});
}
