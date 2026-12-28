<script lang="ts">
	import { Switch as SwitchPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		checked = $bindable(false),
		size = 'default',
		...restProps
	}: WithoutChildrenOrChild<SwitchPrimitive.RootProps> & {
		size?: 'sm' | 'default';
	} = $props();
</script>

<SwitchPrimitive.Root
	bind:ref
	bind:checked
	data-slot="switch"
	data-size={size}
	class={cn(
		'action-outline peer inline-flex shrink-0 items-center justify-start rounded-full bg-[#f0f0f0] data-[state=checked]:bg-sky-on-light',
		'transition-[background-color] duration-300 ease-[ease] focus:field-outline disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
		size === 'sm' ? 'h-[14px] w-[24px] px-px' : 'h-[32px] w-[64px] px-[4px]',
		className
	)}
	{...restProps}
>
	<SwitchPrimitive.Thumb
		data-slot="switch-thumb"
		class={cn(
			'pointer-events-none z-100 block rounded-full bg-white transition-transform duration-300 ease-[ease] motion-reduce:transition-none',
			size === 'sm'
				? 'size-[12px] data-[state=checked]:translate-x-[10px]'
				: 'size-[26px] data-[state=checked]:translate-x-[30px]'
		)}
	/>
</SwitchPrimitive.Root>
