<script lang="ts" module>
	export type Side = 'top' | 'right' | 'bottom' | 'left';
</script>

<script lang="ts">
	import { Dialog as SheetPrimitive } from 'bits-ui';
	import type { ComponentProps, Snippet } from 'svelte';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils.ts';
	import SheetClose from './sheet-close.svelte';
	import SheetOverlay from './sheet-overlay.svelte';
	import SheetPortal from './sheet-portal.svelte';

	let {
		ref = $bindable(null),
		class: className,
		overlayClass,
		side = 'right',
		showCloseButton = true,
		portalProps,
		children,
		...restProps
	}: WithoutChildrenOrChild<SheetPrimitive.ContentProps> & {
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof SheetPortal>>;
		overlayClass?: SheetPrimitive.OverlayProps['class'];
		side?: Side;
		showCloseButton?: boolean;
		children: Snippet;
	} = $props();

	const placement = {
		top: 'inset-x-0 top-0',
		right: 'inset-y-0 right-0 w-full max-w-125',
		bottom: 'inset-x-0 bottom-0',
		left: 'inset-y-0 left-0 w-full max-w-125'
	};
</script>

<SheetPortal {...portalProps}>
	<SheetOverlay class={overlayClass} />
	<SheetPrimitive.Content
		bind:ref
		data-slot="sheet-content"
		data-side={side}
		class={cn(
			'fixed z-50 flex flex-col gap-4 overflow-y-auto bg-white text-navy shadow-[0_20px_20px_rgba(43,156,218,0.25)]',
			placement[side],
			className
		)}
		{...restProps}
	>
		{@render children()}
		{#if showCloseButton}
			<SheetClose
				type="button"
				class="absolute top-3 right-3 grid size-9 place-items-center enabled:hover:text-sky-on-light motion-safe:transition-[color] motion-safe:duration-175 motion-safe:ease-[ease-out]"
			>
				<span aria-hidden="true" class="font-icon font-black">&#xf00d;</span>
				<span class="sr-only">Close</span>
			</SheetClose>
		{/if}
	</SheetPrimitive.Content>
</SheetPortal>
