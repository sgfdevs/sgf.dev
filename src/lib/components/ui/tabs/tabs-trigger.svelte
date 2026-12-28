<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: TabsPrimitive.TriggerProps = $props();
</script>

<TabsPrimitive.Trigger
	bind:ref
	data-slot="tabs-trigger"
	class={cn(
		'px-[30px] py-5 text-left font-bold text-[#6e6d7a] disabled:opacity-50 data-[state=active]:text-inherit',
		'group focus-visible:z-1 focus-visible:-outline-offset-4 disabled:pointer-events-none',
		className
	)}
	{...restProps}
>
	<span class="link-sweep">{@render children?.()}</span>
</TabsPrimitive.Trigger>
