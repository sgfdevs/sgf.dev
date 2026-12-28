<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLTableSectionElement>, HTMLTableSectionElement> = $props();
</script>

<thead
	bind:this={ref}
	data-slot="table-header"
	class={cn('[&_th]:border-b-2 [&_th]:align-bottom', className)}
	{...restProps}
>
	{@render children?.()}
</thead>
