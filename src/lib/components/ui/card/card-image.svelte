<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLImgAttributes } from 'svelte/elements';

	const ribbon =
		'bg-[#6f9dca] pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)]';

	let {
		ref = $bindable(null),
		class: className,
		alt,
		href,
		square = false,
		tags,
		...restProps
	}: WithElementRef<HTMLImgAttributes, HTMLImageElement> & {
		alt: string;
		href?: string;
		square?: boolean;
		tags?: string | readonly string[];
	} = $props();
</script>

{#snippet image()}
	<img
		bind:this={ref}
		data-slot="card-image"
		class={cn(
			'inline size-full align-baseline',
			square ? 'object-contain' : 'object-cover',
			className
		)}
		{alt}
		{...restProps}
	/>
{/snippet}

<figure
	class={['relative overflow-hidden rounded-t-card', square ? 'aspect-square w-full' : 'h-[228px]']}
>
	{#if href}
		<a
			class="block size-full rounded-t-card text-sky-blue -outline-offset-4 outline-navy hover:outline-2"
			{href}
		>
			{@render image()}
		</a>
	{:else}
		{@render image()}
	{/if}
	{#if typeof tags === 'string'}
		<figcaption class={['absolute right-0 bottom-6', ribbon, href && 'pointer-events-none']}>
			{tags}
		</figcaption>
	{:else if tags}
		<figcaption class={['absolute right-0 bottom-4', href && 'pointer-events-none']}>
			{#each tags as tag}
				<div class={['mb-2', ribbon]}>{tag}</div>
			{/each}
		</figcaption>
	{/if}
</figure>
