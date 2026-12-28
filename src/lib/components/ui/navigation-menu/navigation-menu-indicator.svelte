<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.IndicatorProps = $props();
</script>

<NavigationMenuPrimitive.Indicator
	bind:ref
	data-slot="navigation-menu-indicator"
	class={cn('top-full z-1 flex h-1.5 items-end justify-center overflow-hidden', className)}
	{...restProps}
>
	<div class="relative top-[60%] size-2 rotate-45 bg-white"></div>
</NavigationMenuPrimitive.Indicator>
