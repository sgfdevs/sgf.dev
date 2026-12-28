<script lang="ts">
	import { Checkbox as CheckboxPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		indeterminate = $bindable(false),
		class: className,
		...restProps
	}: WithoutChildrenOrChild<CheckboxPrimitive.RootProps> = $props();
</script>

<CheckboxPrimitive.Root
	bind:ref
	data-slot="checkbox"
	class={cn(
		'action-outline peer grid size-[27px] shrink-0 place-items-center text-sky-on-light focus:field-outline disabled:cursor-not-allowed disabled:opacity-50',
		className
	)}
	bind:checked
	bind:indeterminate
	{...restProps}
>
	{#snippet children({ checked, indeterminate })}
		<svg class="absolute inset-0" viewBox="0 0 27 27" aria-hidden="true">
			<rect
				x="1"
				y="1"
				width="25"
				height="25"
				rx="3"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
			/>
			{#if checked && !indeterminate}
				<polygon
					transform="translate(1 1)"
					fill="currentColor"
					points="19.5076923 6 9.74358974 16.3478261 5.72307692 12.0869565 4 13.9130435 9.74358974 20 21.2307692 7.82608696"
				/>
			{/if}
		</svg>
		{#if indeterminate}
			<i
				data-slot="checkbox-indicator"
				aria-hidden="true"
				class="font-icon leading-none font-black not-italic"
			>
				&#xf068;
			</i>
		{/if}
	{/snippet}
</CheckboxPrimitive.Root>
