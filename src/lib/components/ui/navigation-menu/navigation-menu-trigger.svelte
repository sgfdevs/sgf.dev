<script lang="ts" module>
	import { tv } from 'tailwind-variants/lite';
	import { cn } from '#lib/utils.ts';

	export const navigationMenuTriggerStyle = tv({
		base: 'inline-block text-[15px] font-bold tracking-[0.5px] transition-[color] duration-250 ease-[ease] [&:hover]:text-sky-on-light motion-reduce:transition-none'
	});
</script>

<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from 'bits-ui';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: NavigationMenuPrimitive.TriggerProps = $props();
</script>

<NavigationMenuPrimitive.Trigger
	bind:ref
	data-slot="navigation-menu-trigger"
	type="button"
	class={cn(navigationMenuTriggerStyle(), 'group leading-[normal] uppercase', className)}
	{...restProps}
>
	<span class="link-sweep">{@render children?.()}</span>
	<span
		aria-hidden="true"
		class="ml-[5px] inline-block font-icon leading-none font-black group-aria-expanded:rotate-180 motion-safe:transition-transform"
	>
		&#xf078;
	</span>
</NavigationMenuPrimitive.Trigger>
