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

<dt
	bind:this={ref}
	data-slot="card-title"
	class={cn('leading-normal font-semibold', className)}
	{...restProps}
>
	{@render children?.()}
</dt>
