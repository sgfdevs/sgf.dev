<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { HTMLImgAttributes } from 'svelte/elements';

	const ribbon =
		'bg-sky-on-light pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)]';

	let {
		ref = $bindable(null),
		class: className,
		alt,
		square = false,
		tags,
		...restProps
	}: WithElementRef<HTMLImgAttributes, HTMLImageElement> & {
		alt: string;
		square?: boolean;
		tags?: string | readonly string[];
	} = $props();
</script>

<figure
	class={['relative overflow-hidden rounded-t-card', square ? 'aspect-square w-full' : 'h-[228px]']}
>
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
	{#if typeof tags === 'string'}
		<figcaption class={['absolute right-0 bottom-6', ribbon]}>
			{tags}
		</figcaption>
	{:else if tags}
		<figcaption class="absolute right-0 bottom-4">
			{#each tags as tag}
				<div class={['mb-2', ribbon]}>{tag}</div>
			{/each}
		</figcaption>
	{/if}
</figure>
