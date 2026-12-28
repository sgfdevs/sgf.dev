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
	const disabled = $derived(!emblaCtx.canScrollPrev);
</script>

<button
	bind:this={ref}
	type="button"
	data-slot="carousel-previous"
	aria-disabled={disabled}
	tabindex={disabled ? -1 : undefined}
	class={cn(
		controlClass,
		emblaCtx.orientation === 'horizontal'
			? 'inset-y-0 start-0 bg-linear-90/srgb px-[20px]'
			: 'inset-x-0 top-0 bg-linear-180/srgb py-[20px] [&>span]:rotate-90',
		disabled && 'pointer-events-none opacity-0 focus-visible:opacity-100',
		className
	)}
	onclick={emblaCtx.scrollPrev}
	onkeydown={emblaCtx.handleKeyDown}
	{...restProps}
>
	<span class="font-icon leading-none" aria-hidden="true">{'\uf053'}</span>
	<span class="sr-only">Previous slide</span>
</button>
