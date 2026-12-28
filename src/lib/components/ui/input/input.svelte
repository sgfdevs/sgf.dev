<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from 'svelte/elements';

	type InputType = Exclude<HTMLInputTypeAttribute, 'file'>;

	type Props = WithElementRef<
		Omit<HTMLInputAttributes, 'type'> &
			({ type: 'file'; files?: FileList | null } | { type?: InputType; files?: undefined }),
		HTMLInputElement
	>;

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		class: className,
		'data-slot': dataSlot = 'input',
		...restProps
	}: Props = $props();

	const classes = $derived(
		cn(
			'h-[64px] w-full rounded-[3px] border border-[#c1c1c1] px-[16px] py-0',
			'font-control leading-[normal] text-black placeholder:text-muted-foreground focus:field-outline',
			'aria-invalid:border-[#d23634] [&.input-validation-error]:border-[#d23634]',
			className
		)
	);
</script>

{#if type === 'file'}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={classes}
		type="file"
		bind:files
		bind:value
		{...restProps}
	/>
{:else}
	<input bind:this={ref} data-slot={dataSlot} class={classes} {type} bind:value {...restProps} />
{/if}
