<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { FeaturedMembersData } from '#lib/server/pages/directory.ts';
	import MemberCard from '#lib/components/members/MemberCard.svelte';

	const scrollDistancePx = 300;
	const scrollDurationMs = 100;
	const edgeInsetPx = 50;

	let { featured }: { featured: FeaturedMembersData } = $props();
	let scroller: HTMLDivElement;
	let frame = 0;
	let disabled = $state(0);

	function move(event: MouseEvent, direction: number) {
		event.preventDefault();
		cancelAnimationFrame(frame);
		const start = performance.now();
		const left = scroller.scrollLeft;
		scroller.style.scrollSnapType = 'none';

		function step(now: number) {
			const progress = Math.min(1, (now - start) / scrollDurationMs);
			const easedProgress = (1 - Math.cos(progress * Math.PI)) / 2;
			scroller.scrollLeft = left + direction * scrollDistancePx * easedProgress;
			if (progress < 1) {
				frame = requestAnimationFrame(step);
				return;
			}

			scroller.style.scrollSnapType = '';
			const offset = Math.abs(scroller.children[0].getBoundingClientRect().left);
			const atEdge =
				offset === edgeInsetPx ||
				Math.abs(offset + scroller.clientWidth - scroller.scrollWidth) === edgeInsetPx;
			disabled = atEdge ? direction : 0;
		}
		frame = requestAnimationFrame(step);
	}

	onDestroy(() => {
		if (frame) {
			cancelAnimationFrame(frame);
		}
	});
</script>

<section
	class={[
		'relative pt-[43px] pb-[122px]',
		'before:absolute before:-top-[30px] before:z-1 before:h-[30px] before:w-full before:rounded-t-card before:bg-white',
		'[&_a:focus-visible]:outline-none'
	]}
>
	<header class="mb-[46px] flex justify-between px-[50px] [@media(max-width:1024px)]:flex-wrap">
		<section>
			<img class="inline align-baseline" src="/images/headlines/directory.svg" alt="Directory" />
			<span class="[@media(max-width:1024px)]:block">Find the Best Agencies and Professionals</span>
		</section>
		<section class="flex items-end">
			<span class="mr-[14px] font-light [@media(max-width:1024px)]:block">
				<strong class="font-bold">{featured.total}</strong> Members
			</span>
		</section>
	</header>
	<div class="relative">
		{#each [-1, 1] as direction}
			<!-- svelte-ignore a11y_invalid_attribute (Keep native link focus and Space scrolling at both carousel edges.) -->
			<a
				href="#"
				class={[
					'absolute inset-y-0 z-10 flex items-center px-[20px] text-navy backdrop-blur-[2px] transition-opacity duration-250 ease-[ease]',
					'from-[#ffffffe6] via-[#ffffffb3] via-70% to-[#ffffff66]',
					direction === -1 ? 'left-0 bg-linear-90/srgb' : 'inset-e-0 bg-linear-270/srgb',
					disabled === direction && 'pointer-events-none opacity-0'
				]}
				aria-label={direction === -1 ? 'Scroll left' : 'Scroll right'}
				onclick={(event) => move(event, direction)}
			>
				<span class="font-icon leading-none" aria-hidden="true">
					{direction === -1 ? '\uf053' : '\uf054'}
				</span>
			</a>
		{/each}
		<div
			class="flex snap-x snap-mandatory gap-[30px] overflow-x-auto [&::-webkit-scrollbar]:hidden"
			bind:this={scroller}
		>
			<div
				class="ml-[50px] flex max-w-[316px] shrink-0 snap-end flex-col rounded-card border border-[#f5f7f7] bg-[#f5f7f7] px-[23px] py-7 text-[14px] text-navy"
			>
				<dl>
					<dt class="mb-[15px] leading-normal font-semibold text-black">Professional Directory</dt>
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
							class="inline-flex h-10 items-center rounded-button border border-sky-blue px-6 font-semibold"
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
