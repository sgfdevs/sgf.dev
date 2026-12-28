<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import type { SponsorsData } from '#lib/server/pages/sponsors.ts';

	let {
		sponsors,
		sponsorshipUrl
	}: {
		sponsors: SponsorsData;
		sponsorshipUrl: string | null;
	} = $props();
</script>

<section class="overflow-hidden bg-navy py-[43px] text-white">
	<header
		class="mb-[46px] flex justify-between pr-[50px] pl-[calc(var(--spacing-site-edge)+50px)] [@media(max-width:1024px)]:flex-wrap"
	>
		<div class="z-500 mr-[30px]">
			<img class="mr-2 inline align-baseline" src="/images/headlines/sponsor.svg" alt="Sponsors" />
			<span class="[@media(max-width:1024px)]:mb-[1em] [@media(max-width:1024px)]:block">
				We are proudly supported by these companies & brands
			</span>
		</div>
		<div class="circuit relative -top-[30px] h-[58px] w-full flex-1"></div>
	</header>

	<div class="mx-[calc(var(--spacing-site-edge)+50px)] card-grid">
		<div
			class="flex max-w-full flex-col rounded-card bg-[#f5f7f7] px-[23px] py-7 text-[14px] text-navy"
		>
			<dl>
				<dt class="mb-[15px] leading-normal font-semibold text-black">Sponsorship Opportunities</dt>
				<dd class="text-2xl leading-8 font-bold tracking-[-0.32px]">
					Connect with the developer community in Springfield
				</dd>
			</dl>
			{#if sponsorshipUrl}
				<footer class="mt-auto">
					<Button href={sponsorshipUrl} variant="outline-black">Become a Sponsor</Button>
				</footer>
			{/if}
		</div>

		{#each sponsors as sponsor}
			<Card.Root class="border-0">
				<Card.Image
					href={sponsor.href}
					src={sponsor.image}
					alt={sponsor.name}
					tags={sponsor.founding ? 'Founding Sponsor' : undefined}
				/>
				<Card.Content as="dl">
					<Card.Title><a href={sponsor.href}>{sponsor.name}</a></Card.Title>
					{#if sponsor.website}
						<Card.Description class="font-light text-[#6f9dca]">
							<a href={sponsor.website.href} target="_blank" rel="noopener">
								{sponsor.website.label}
							</a>
						</Card.Description>
					{/if}
				</Card.Content>
			</Card.Root>
		{/each}
	</div>
</section>

<style>
	.circuit::before,
	.circuit::after {
		position: absolute;
		content: '';
		background-repeat: no-repeat;
	}

	.circuit::before {
		top: 0;
		left: 0;
		width: calc(100% + 130px);
		height: 62px;
		background-image:
			url('/images/circuitry/sponsor_upper_left.svg'), linear-gradient(#6f9dca, #6f9dca),
			url('/images/circuitry/sponsor_upper_right.svg');
		background-size:
			149px 51px,
			calc(100% - 155px) 2px,
			8px 8px;
		background-position:
			0 10px,
			147px 10px,
			right 7px;
	}

	.circuit::after {
		top: 24px;
		left: 110px;
		width: 100%;
		height: 41px;
		background-image:
			url('/images/circuitry/sponsor_lower_left.svg'), linear-gradient(#6f9dca, #6f9dca),
			url('/images/circuitry/sponsor_lower_right.svg');
		background-size:
			41px 31px,
			calc(100% - 225px) 2px,
			8px 8px;
		background-position:
			0 10px,
			35px 10px,
			calc(100% - 184px) 7px;
	}
</style>
