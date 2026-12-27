<script lang="ts">
	import type { Link } from '#lib/server/navigation.ts';
	import type { PageBlocksData } from '#lib/server/page-blocks.ts';

	let { blocks }: { blocks: PageBlocksData } = $props();
</script>

{#snippet button(link: Link, classes: string)}
	<a
		href={link.href}
		data-sveltekit-reload={link.external}
		target={link.newTab ? '_blank' : undefined}
		rel={link.newTab ? 'noopener' : undefined}
		class="inline-flex h-10 items-center rounded-[25.5px] px-6 text-[14px] font-semibold {classes}"
	>
		{link.label}
	</a>
{/snippet}

{#if blocks.length}
	<div class="editorial [&_a]:outline-none" data-sveltekit-reload>
		{#each blocks as block}
			{#if block.contentType === 'hero'}
				<section class="hero relative min-h-[353px] overflow-x-hidden rounded-[20px] text-white">
					<div class="relative px-[15px] md:px-[30px] lg:px-[50px]">
						<div class="content">
							<h1 class="text-[20px] leading-[30px] md:text-[2em] md:leading-[43px]">
								{block.heading}
							</h1>
							{#if block.introduction?.trim()}
								<p>{block.introduction}</p>
							{/if}
							{#if block.button}
								<p>{@render button(block.button, 'bg-sky-blue text-white md:px-9')}</p>
							{/if}
						</div>
					</div>
				</section>
			{:else if block.contentType === 'cardGrid'}
				<section
					class="grid grid-cols-[repeat(auto-fit,minmax(315px,1fr))] gap-x-[27px] gap-y-[25px] px-8 py-16"
				>
					{#each block.cards as card}
						<article
							class={[
								'flex min-h-[284px] flex-col rounded-[27px] border border-[#f5f7f7] px-[23px] py-7',
								card.featured
									? 'bg-[#f5f7f7] text-[27px] text-navy'
									: 'bg-sky-blue text-[14px] text-white'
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
									{@render button(
										card.button,
										card.featured ? 'border border-black text-black' : 'bg-navy text-white'
									)}
								</footer>
							{/if}
						</article>
					{/each}
				</section>
			{:else if block.contentType === 'richTextEditor'}
				<section class="rich-text mx-auto max-w-[90ch]">
					{@html block.html}
				</section>
			{:else if block.contentType === 'markdown'}
				{@html block.html}
			{/if}
		{/each}
	</div>
{/if}

<style>
	.hero {
		padding: 102px 0 102px 50px;
		background: #153558 url('/images/circuitry/circuit_graphic.svg') 52vw center / 700px 450px
			no-repeat;

		.content {
			max-width: 49%;
		}
	}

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
		.hero {
			padding: 50px 0 96px;
			background-position: 57vw center;

			.content {
				max-width: 58ch;
			}
		}

		.rich-text {
			padding-top: 20px;
		}
	}

	@media (max-width: 768px) {
		.hero {
			padding: 130px 0 70px;
			background-position: 65vw 80%;
			background-size: 568px 257px;

			.content {
				max-width: 795px;
			}
		}

		.hero p,
		.rich-text :global(p) {
			max-width: 450px;
		}
	}

	@media (max-width: 767px) {
		.hero {
			padding: 170px 0 40px;
			background-image: none;

			&::after {
				content: '';
				position: absolute;
				top: -23px;
				left: 0;
				width: 100%;
				height: 180px;
				background: url('/images/circuitry/circuit_graphic.svg') right bottom / 120% no-repeat;
			}
		}

		.hero .content,
		.hero p,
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
