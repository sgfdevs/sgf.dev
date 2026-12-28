<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		errors,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLSpanElement>> & {
		errors?: Array<{ message?: string } | undefined>;
	} = $props();

	const message = $derived(
		errors
			?.map((error) => error?.message)
			.filter(Boolean)
			.join(' ')
	);
</script>

{#if children || message}
	<span
		bind:this={ref}
		role={restProps['aria-live'] ? undefined : 'alert'}
		data-slot="field-error"
		class={cn(
			'field-validation-error col-start-2 row-start-1 text-right text-[18px] tracking-[0.5px] text-[#d23634]',
			className
		)}
		{...restProps}
	>
		{#if children}
			{@render children()}
		{:else}
			{message}
		{/if}
	</span>
{/if}
