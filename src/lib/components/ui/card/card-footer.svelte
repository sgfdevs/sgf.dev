<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> = $props();
</script>

<footer bind:this={ref} data-slot="card-footer" class={cn('mt-5 flex', className)} {...restProps}>
	{@render children?.()}
</footer>
