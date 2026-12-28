<script lang="ts">
	import { markdownLinks } from '#lib/markdown-links.ts';
	import CardGrid from './CardGrid.svelte';
	import Hero from './Hero.svelte';
	import type { PageBlocksData } from './page-blocks.server.ts';

	let { blocks }: { blocks: PageBlocksData } = $props();
</script>

{#if blocks.length}
	<div class="editorial">
		{#each blocks as block}
			{#if block.contentType === 'hero'}
				<Hero hero={block} />
			{:else}
				<div
					class="mx-site-edge"
					{@attach block.contentType === 'markdown' ? markdownLinks(block.html) : undefined}
				>
					{#if block.contentType === 'cardGrid'}
						<CardGrid cards={block.cards} />
					{:else if block.contentType === 'richTextEditor'}
						<section class="rich-text mx-auto max-w-[90ch]">
							{@html block.html}
						</section>
					{:else if block.contentType === 'markdown'}
						{@html block.html}
					{/if}
				</div>
			{/if}
		{/each}
	</div>
{/if}

<style>
	.rich-text {
		:global(h2) {
			font-size: 32px;
			line-height: 40px;
			margin-bottom: 0;
			color: var(--color-navy);
		}

		:global(p),
		:global(ol li) {
			padding-bottom: 1rem;
		}
	}

	@media (max-width: 1400px) {
		.rich-text {
			padding-top: 20px;
		}
	}

	@media (max-width: 768px) {
		.rich-text :global(p) {
			max-width: 450px;
		}
	}

	@media (max-width: 767px) {
		.rich-text :global(p) {
			max-width: 100%;
		}

		.rich-text {
			padding-top: 30px;

			:global(h2) {
				font-size: 20px;
				line-height: 30px;
			}
		}
	}

	@media (max-width: 700px) {
		.rich-text {
			padding: 28px 23px;
		}
	}
</style>
