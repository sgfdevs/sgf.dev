<script lang="ts">
	import BlockButton from './BlockButton.svelte';
	import type { CardGridData } from './card-grid.server.ts';

	let { cards }: { cards: CardGridData } = $props();
</script>

<section
	class="grid grid-cols-[repeat(auto-fit,minmax(315px,1fr))] gap-x-[27px] gap-y-[25px] px-8 py-16"
>
	{#each cards as card}
		<article
			class={[
				'flex min-h-[284px] flex-col rounded-[27px] border border-[#f5f7f7] px-[23px] py-7',
				card.featured ? 'bg-[#f5f7f7] text-[27px] text-navy' : 'bg-sky-blue text-[14px] text-white'
			]}
		>
			<dl class="m-0 text-navy">
				<dt
					class={[
						'mb-[15px] pb-4 text-[14px] leading-[1.5em]',
						card.featured ? 'font-semibold text-black' : 'font-bold'
					]}
				>
					{card.heading}
				</dt>
				{#if card.description?.trim()}
					<dd
						class={[
							'ml-0 text-[27px] font-bold tracking-[-0.32px]',
							card.featured ? 'leading-[35px] text-black' : 'leading-[34px] text-white'
						]}
					>
						{card.description}
					</dd>
				{/if}
			</dl>
			{#if card.button}
				<footer class={['mt-auto', !card.featured && 'pt-20']}>
					<BlockButton
						link={card.button}
						classes={card.featured ? 'border border-black text-black' : 'bg-navy text-white'}
					/>
				</footer>
			{/if}
		</article>
	{/each}
</section>
