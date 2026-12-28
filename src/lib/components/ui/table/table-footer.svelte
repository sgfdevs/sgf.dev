<script lang="ts">
	import type { WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLTableSectionElement>, HTMLTableSectionElement> = $props();
</script>

<tfoot bind:this={ref} data-slot="table-footer" {...restProps}>
	{@render children?.()}
</tfoot>
