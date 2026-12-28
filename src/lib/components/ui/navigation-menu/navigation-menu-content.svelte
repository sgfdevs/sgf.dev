<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.ContentProps = $props();
</script>

<NavigationMenuPrimitive.Content
	bind:ref
	data-slot="navigation-menu-content"
	class={cn(
		'w-max max-w-[min(360px,90vw)] px-[42px] text-center wrap-anywhere',
		'absolute top-full left-1/2 z-100 mt-[15px] -translate-x-1/2',
		'rounded-card bg-white shadow-[5px_5px_20px_rgba(0,0,0,0.5)]',
		className
	)}
	{...restProps}
/>
