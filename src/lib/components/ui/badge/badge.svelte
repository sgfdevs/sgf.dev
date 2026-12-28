<script lang="ts" module>
	import { type VariantProps, tv } from 'tailwind-variants/lite';

	export const badgeVariants = tv({
		base: 'inline-flex h-[40px] items-center rounded-button border px-[24px] text-[14px] font-semibold',
		variants: {
			variant: {
				default: 'border-divider text-black',
				outline: 'border-sky-on-light text-sky-on-light'
			}
		},
		defaultVariants: {
			variant: 'default'
		}
	});

	export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		href,
		class: className,
		variant = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		variant?: BadgeVariant;
	} = $props();
</script>

<svelte:element
	this={href ? 'a' : 'span'}
	bind:this={ref}
	data-slot="badge"
	{href}
	class={cn(
		href
			? [
					buttonVariants({ variant: 'outline' }),
					'-outline-offset-4 focus-visible:transition-none focus-visible:hover:outline-white'
				]
			: badgeVariants({ variant }),
		className
	)}
	{...restProps}
>
	{#if href}
		<span>{@render children?.()}</span>
	{:else}
		{@render children?.()}
	{/if}
</svelte:element>
