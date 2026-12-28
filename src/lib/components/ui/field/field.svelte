<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants/lite';

	export const fieldVariants = tv({
		base: 'group/field mb-[35px]',
		variants: {
			orientation: {
				vertical: 'grid [&>:is(input,textarea,.input)]:col-span-2',
				horizontal: 'flex items-center gap-2',
				responsive: 'flex flex-col gap-2 @md/field-group:flex-row @md/field-group:items-center'
			}
		},
		defaultVariants: {
			orientation: 'vertical'
		}
	});

	export type FieldOrientation = VariantProps<typeof fieldVariants>['orientation'];
</script>

<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		orientation = 'vertical',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		orientation?: FieldOrientation;
	} = $props();
</script>

<div
	bind:this={ref}
	role="group"
	data-slot="field"
	data-orientation={orientation}
	class={cn(fieldVariants({ orientation }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
