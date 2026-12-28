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
		'action-outline peer inline-flex shrink-0 items-center justify-start rounded-full bg-[#f0f0f0] text-sky-on-light inset-ring inset-ring-current data-[state=checked]:bg-current',
		'focus:field-outline disabled:cursor-not-allowed disabled:opacity-50',
		'forced-colors:bg-[Canvas] forced-colors:text-[ButtonText] forced-colors:forced-color-adjust-none forced-colors:before:outline-[Highlight] forced-colors:focus:outline-[Highlight]',
		size === 'sm' ? 'h-[14px] w-[24px] px-px' : 'h-[32px] w-[64px] px-[4px]',
		className
	)}
	{...restProps}
>
	<SwitchPrimitive.Thumb
		data-slot="switch-thumb"
		class={cn(
			'pointer-events-none z-100 block rounded-full bg-current data-[state=checked]:bg-white forced-colors:data-[state=checked]:bg-[Canvas]',
			'motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[ease]',
			size === 'sm'
				? 'size-[12px] data-[state=checked]:translate-x-[10px]'
				: 'size-[26px] data-[state=checked]:translate-x-[30px]'
		)}
	/>
</SwitchPrimitive.Root>
