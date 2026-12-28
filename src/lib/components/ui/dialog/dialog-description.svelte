<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DialogPrimitive.DescriptionProps = $props();
</script>

<DialogPrimitive.Description
	bind:ref
	data-slot="dialog-description"
	class={cn(
		'inline-block max-w-[calc(100%-20px)] px-2.5 text-left align-top text-base leading-[normal] font-normal wrap-break-word text-black/64',
		className
	)}
	{...restProps}
/>
