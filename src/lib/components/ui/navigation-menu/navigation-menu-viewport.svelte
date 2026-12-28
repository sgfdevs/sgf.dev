<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.ViewportProps = $props();
</script>

<NavigationMenuPrimitive.Viewport
	bind:ref
	data-slot="navigation-menu-viewport"
	class={cn('contents', className)}
	{...restProps}
/>
