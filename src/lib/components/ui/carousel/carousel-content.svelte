<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import emblaCarouselSvelte from 'embla-carousel-svelte';
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import { type CarouselOptions, getEmblaContext } from './context.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

	const emblaCtx = getEmblaContext();
	const options = $derived<CarouselOptions>({
		container: '[data-embla-container]',
		slides: '[data-embla-slide]',
		...emblaCtx.options,
		axis: emblaCtx.orientation === 'horizontal' ? 'x' : 'y'
	});
</script>

<div
	data-slot="carousel-content"
	class="overflow-hidden"
	{@attach fromAction(emblaCarouselSvelte, () => ({ options, plugins: emblaCtx.plugins }))}
	{...{ onemblaInit: emblaCtx.onInit }}
>
	<div
		bind:this={ref}
		class={cn(
			'flex touch-pinch-zoom gap-[30px]',
			emblaCtx.orientation === 'horizontal' ? 'touch-pan-y' : 'touch-pan-x flex-col',
			className
		)}
		data-embla-container=""
		{...restProps}
	>
		{@render children?.()}
	</div>
</div>
