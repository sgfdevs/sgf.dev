<script lang="ts">
	import type { WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLTableRowElement>, HTMLTableRowElement> = $props();
</script>

<tr bind:this={ref} data-slot="table-row" {...restProps}>
	{@render children?.()}
</tr>
