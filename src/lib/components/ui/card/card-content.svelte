<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		as = 'div',
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> & { as?: 'div' | 'dl' } = $props();
</script>

<svelte:element
	this={as}
	bind:this={ref}
	data-slot="card-content"
	class={cn(
		'rounded-b-card bg-white px-4 pt-[14px] pb-[13px] text-navy group-data-[size=sm]/card:px-3',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>
