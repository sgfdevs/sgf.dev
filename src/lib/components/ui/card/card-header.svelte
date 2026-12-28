<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDListElement>, HTMLDListElement> = $props();
</script>

<dl bind:this={ref} data-slot="card-header" class={cn('text-center', className)} {...restProps}>
	{@render children?.()}
</dl>
