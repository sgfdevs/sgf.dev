<script lang="ts">
	import type { sponsorCards } from '#lib/server/pages/sponsors.ts';

	let {
		sponsors,
		sponsorshipUrl
	}: {
		sponsors: ReturnType<typeof sponsorCards>;
		sponsorshipUrl: string | null;
	} = $props();
</script>

<section
	class="overflow-hidden bg-navy px-[50px] py-[43px] text-white [&_a:focus-visible]:outline-none"
>
	<header class="mb-[46px] flex justify-between">
		<div class="z-500 mr-[30px]">
			<img class="mr-2 inline align-baseline" src="/images/headlines/sponsor.svg" alt="Sponsors" />
			<span>We are proudly supported by these companies & brands</span>
		</div>
		<div class="circuit relative -top-[30px] h-[58px] w-full flex-1"></div>
	</header>

	<div class="grid grid-cols-[repeat(auto-fill,minmax(315px,1fr))] gap-x-[27px] gap-y-[25px]">
		<div
			class="flex max-w-full flex-col rounded-[27px] bg-[#f5f7f7] px-[23px] py-7 text-[14px] text-navy"
		>
			<dl>
				<dt class="mb-[15px] leading-[1.5] font-semibold text-black">Sponsorship Opportunities</dt>
				<dd class="text-2xl leading-8 font-bold tracking-[-0.32px]">
					Connect with the developer community in Springfield
				</dd>
			</dl>
			{#if sponsorshipUrl}
				<footer class="mt-auto">
					<a
						href={sponsorshipUrl}
						class="inline-flex h-10 items-center rounded-[25.5px] border border-black px-6 font-semibold text-black"
					>
						Become a Sponsor
					</a>
				</footer>
			{/if}
		</div>

		{#each sponsors as sponsor}
			<div class="max-w-full">
				<figure class="relative h-[228px] overflow-hidden rounded-t-[27px]">
					<a href={sponsor.href} class="text-sky-blue">
						<img
							class="inline size-full object-cover align-baseline"
							src={sponsor.image}
							alt={sponsor.name}
						/>
					</a>
					{#if sponsor.founding}
						<figcaption
							class="absolute right-0 bottom-6 bg-[#6f9dca] pr-[5px] pl-[14px] text-[14px] leading-[23px]"
						>
							Founding Sponsor
						</figcaption>
					{/if}
				</figure>
				<dl class="rounded-b-[27px] bg-white px-4 pt-[14px] pb-[13px] leading-[1.5] text-navy">
					<dt class="font-semibold"><a href={sponsor.href}>{sponsor.name}</a></dt>
					{#if sponsor.website}
						<dd class="text-[15px] font-light text-[#6f9dca]">
							<a href={sponsor.website.href} target="_blank" rel="noopener">
								{sponsor.website.label}
							</a>
						</dd>
					{/if}
				</dl>
			</div>
		{/each}
	</div>
</section>

<style>
	@media (width <= 1024px) {
		header {
			flex-wrap: wrap;
		}

		header span {
			display: block;
			margin-bottom: 1em;
		}
	}

	figcaption {
		clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 7px 50%);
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
