<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { cn, type WithElementRef, type WithoutChildren } from '#lib/utils.ts';
	import { controlClass, getEmblaContext } from './context.ts';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithElementRef<WithoutChildren<HTMLButtonAttributes>, HTMLButtonElement> = $props();

	const emblaCtx = getEmblaContext();
	const disabled = $derived(!emblaCtx.canScrollNext);
</script>

<button
	bind:this={ref}
	type="button"
	data-slot="carousel-next"
	aria-disabled={disabled}
	tabindex={disabled ? -1 : undefined}
	class={cn(
		controlClass,
		emblaCtx.orientation === 'horizontal'
			? 'inset-y-0 end-0 bg-linear-270/srgb px-[20px]'
			: 'inset-x-0 bottom-0 bg-linear-0/srgb py-[20px] [&>span]:rotate-90',
		disabled && 'pointer-events-none opacity-0 focus-visible:opacity-100',
		className
	)}
	onclick={emblaCtx.scrollNext}
	onkeydown={emblaCtx.handleKeyDown}
	{...restProps}
>
	<span class="font-icon leading-none" aria-hidden="true">{'\uf054'}</span>
	<span class="sr-only">Next slide</span>
</button>
