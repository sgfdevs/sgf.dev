<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLTableAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		containerLabel,
		children,
		...restProps
	}: WithElementRef<HTMLTableAttributes, HTMLTableElement> & { containerLabel?: string } = $props();

	let containerWidth = $state(0);
	let tableWidth = $state(0);
	const scrollable = $derived(tableWidth > containerWidth);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need focus to scroll wide tables.) -->
<div
	data-slot="table-container"
	class="relative w-full overflow-x-auto"
	bind:clientWidth={containerWidth}
	tabindex={scrollable ? 0 : undefined}
	role={scrollable && containerLabel ? 'region' : undefined}
	aria-label={scrollable ? containerLabel : undefined}
>
	<table
		bind:this={ref}
		bind:offsetWidth={tableWidth}
		data-slot="table"
		class={cn('w-full caption-bottom text-left text-[#212529]', className)}
		{...restProps}
	>
		{@render children?.()}
	</table>
</div>
