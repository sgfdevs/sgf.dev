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
		'action-outline peer size-[27px] shrink-0 focus:field-outline disabled:cursor-not-allowed disabled:opacity-50',
		"bg-[url('/images/checkbox_unchecked.svg')] data-[state=checked]:bg-[url('/images/checkbox_checked.svg')]",
		className
	)}
	bind:checked
	bind:indeterminate
	{...restProps}
>
	{#snippet children({ indeterminate })}
		{#if indeterminate}
			<i
				data-slot="checkbox-indicator"
				aria-hidden="true"
				class="font-icon leading-none font-black text-[#6f9dca] not-italic"
			>
				&#xf068;
			</i>
		{/if}
	{/snippet}
</CheckboxPrimitive.Root>
