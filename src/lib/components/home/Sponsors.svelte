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
			<Card.Root class="flex min-w-0 flex-col border-0 bg-white">
				<a
					href={sponsor.href}
					class="group grow rounded-t-card text-navy last:rounded-b-card hover:text-[#2e6b9a] focus-visible:outline-sky-blue"
				>
					<Card.Image
						src={sponsor.image}
						alt=""
						tags={sponsor.founding ? 'Founding Sponsor' : undefined}
					/>
					<span
						class="sponsor-label block px-4 pt-3 pb-2.5 text-lg leading-normal font-semibold underline-offset-4 group-hover:underline group-focus-visible:underline"
					>
						{sponsor.name}
					</span>
				</a>
				{#if sponsor.website}
					<a
						href={sponsor.website.href}
						target="_blank"
						rel="noopener"
						class="group flex items-center justify-between gap-3 rounded-b-card border-t border-[#d8e5ef] bg-[#f3f8fc] pt-2.5 pr-4.5 pb-3 pl-4 text-[15px] leading-normal font-medium text-[#2e6b9a] hover:bg-[#e6f0f8] focus-visible:-outline-offset-4"
					>
						<span
							class="sponsor-label underline-offset-4 group-hover:underline group-focus-visible:underline"
						>
							{sponsor.website.label}
						</span>
						<span class="sr-only">opens in a new tab</span>
						<span class="shrink-0 font-icon text-xs leading-none font-black" aria-hidden="true">
							&#xf35d;
						</span>
					</a>
				{/if}
			</Card.Root>
		{/each}
	</div>
</section>

<style>
	@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
		a {
			transition:
				color 175ms ease-out,
				background-color 175ms ease-out;
		}

		.sponsor-label {
			transition: text-decoration-color 175ms ease-out;
		}

		a:not(:hover, :focus-visible) .sponsor-label {
			text-decoration: underline transparent;
		}
	}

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
