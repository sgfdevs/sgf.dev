<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { PageData } from './$types';
	import MemberCard from './MemberCard.svelte';

	let { featured }: { featured: NonNullable<PageData['featured']> } = $props();
	let scroller: HTMLDivElement;
	let frame = 0;
	let disabled = $state(0);

	function move(direction: number) {
		cancelAnimationFrame(frame);
		const start = performance.now();
		const left = scroller.scrollLeft;
		scroller.style.scrollSnapType = 'none';

		function step(now: number) {
			const progress = Math.min(1, (now - start) / 100);
			scroller.scrollLeft = left + (direction * 300 * (1 - Math.cos(progress * Math.PI))) / 2;
			if (progress < 1) {
				frame = requestAnimationFrame(step);
				return;
			}

			scroller.style.scrollSnapType = '';
			const edge =
				scroller.scrollLeft === 0 ||
				scroller.scrollLeft + scroller.clientWidth === scroller.scrollWidth;
			disabled = edge ? direction : 0;
		}
		frame = requestAnimationFrame(step);
	}

	onDestroy(() => {
		if (frame) cancelAnimationFrame(frame);
	});
</script>

<section
	class="relative pt-[43px] pb-[122px] before:absolute before:-top-[30px] before:z-1 before:h-[30px] before:w-full before:rounded-t-[27px] before:bg-white [&_a:focus-visible]:outline-none"
>
	<header class="mb-[46px] flex justify-between px-[50px]">
		<section>
			<img class="inline align-baseline" src="/images/headlines/directory.svg" alt="Directory" />
			<span>Find the Best Agencies and Professionals</span>
		</section>
		<section class="flex items-end">
			<span class="mr-[14px] font-light">
				<strong class="font-bold">{featured.total}</strong> Members
			</span>
		</section>
	</header>
	<div class="relative">
		<button
			type="button"
			aria-label="Scroll left"
			onclick={() => move(-1)}
			disabled={disabled === -1}
		>
			<span class="font-icon leading-none" aria-hidden="true">&#xf053;</span>
		</button>
		<button
			type="button"
			aria-label="Scroll right"
			onclick={() => move(1)}
			disabled={disabled === 1}
		>
			<span class="font-icon leading-none" aria-hidden="true">&#xf054;</span>
		</button>
		<div
			class="flex snap-x snap-mandatory gap-[30px] overflow-x-auto [&::-webkit-scrollbar]:hidden"
			bind:this={scroller}
		>
			<div
				class="ml-[50px] flex max-w-[316px] shrink-0 snap-end flex-col rounded-[27px] border border-[#f5f7f7] bg-[#f5f7f7] px-[23px] py-7 text-[14px] text-navy"
			>
				<dl>
					<dt class="mb-[15px] leading-[1.5] font-semibold text-black">Professional Directory</dt>
					<dd class="text-2xl leading-8 font-bold tracking-[-0.32px]">
						Find the <strong class="font-bold text-sky-blue">best agencies</strong> and
						<strong class="font-bold text-sky-blue">talented professionals</strong> in Southwest
						Missouri
					</dd>
				</dl>
				<p>{featured.total} profiles found</p>
				{#if featured.directoryUrl}
					<footer class="mt-auto">
						<a
							href={featured.directoryUrl}
							class="inline-flex h-10 items-center rounded-[25.5px] border border-sky-blue px-6 font-semibold"
						>
							Explore
						</a>
					</footer>
				{/if}
			</div>
			{#each featured.members as member}
				<MemberCard {member} featured />
			{/each}
		</div>
	</div>
</section>

<style>
	@media (width <= 1024px) {
		header {
			flex-wrap: wrap;
		}

		header span {
			display: block;
		}
	}

	button {
		position: absolute;
		inset: 0 auto 0 0;
		z-index: 10;
		display: flex;
		align-items: center;
		padding-inline: 20px;
		background: linear-gradient(90deg, #ffffffe6 0%, #ffffffb3 70%, #ffffff66 100%);
		backdrop-filter: blur(2px);
		color: var(--color-navy);
		transition: opacity 0.25s;
	}

	button + button {
		inset-inline: auto 0;
		background: linear-gradient(270deg, #ffffffe6 0%, #ffffffb3 70%, #ffffff66 100%);
	}

	button:disabled {
		opacity: 0;
		pointer-events: none;
	}
</style>
