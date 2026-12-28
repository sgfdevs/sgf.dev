<script lang="ts" module>
	import { type VariantProps, tv } from 'tailwind-variants/lite';
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	export const buttonVariants = tv({
		base: 'inline-flex items-center text-[14px] font-semibold aria-disabled:pointer-events-none',
		variants: {
			variant: {
				solid: 'button-solid',
				outline: 'button-outline'
			},
			size: {
				default: 'h-10 rounded-button px-6',
				sm: 'h-[30px] rounded-button px-[14px]',
				lg: 'h-16 rounded-[33px] px-9 [@media(max-width:767px)]:px-6',
				wide: 'h-10 rounded-button px-9 [@media(max-width:767px)]:px-6'
			}
		},
		defaultVariants: {
			variant: 'solid',
			size: 'default'
		}
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
	export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			variant?: ButtonVariant;
			size?: ButtonSize;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = 'solid',
		size = 'default',
		ref = $bindable(null),
		href = undefined,
		type = 'button',
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? 'link' : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}
