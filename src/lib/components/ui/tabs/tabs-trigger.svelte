<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: TabsPrimitive.TriggerProps = $props();
</script>

<TabsPrimitive.Trigger
	bind:ref
	data-slot="tabs-trigger"
	class={cn(
		'px-[30px] py-5 text-left font-bold text-[#6e6d7a] transition-colors duration-100 focus:z-1 disabled:opacity-50 data-[state=active]:text-inherit',
		className
	)}
	{...restProps}
/>
