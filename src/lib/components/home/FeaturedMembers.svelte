<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { FeaturedMembersData } from '#lib/server/pages/directory.ts';
	import MemberCard from '#lib/components/members/MemberCard.svelte';
	import * as Carousel from '#lib/components/ui/carousel/index.ts';

	let { featured }: { featured: FeaturedMembersData } = $props();

	const titleId = $props.id();
</script>

<section
	class={[
		'relative px-site-edge pt-[43px] pb-[122px]',
		'before:absolute before:inset-x-0 before:-top-[30px] before:z-1 before:h-[30px] before:rounded-t-card before:bg-white'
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
	<Carousel.Root
		aria-labelledby={titleId}
		opts={{
			align: 'start',
			breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } }
		}}
	>
		<Carousel.Previous aria-label="Scroll left" />
		<Carousel.Next aria-label="Scroll right" />
		<Carousel.Content class="mx-[50px]">
			<Carousel.Item
				class="flex max-w-[316px] flex-col rounded-card border border-[#f5f7f7] bg-card px-[23px] py-7 text-[14px] text-navy"
			>
				<dl>
					<dt id={titleId} class="mb-[15px] leading-normal font-semibold text-black">
						Professional Directory
					</dt>
					<dd class="text-2xl leading-8 font-bold tracking-[-0.32px]">
						Find the <strong class="font-bold text-sky-on-light">best agencies</strong> and
						<strong class="font-bold text-sky-on-light">talented professionals</strong> in Southwest
						Missouri
					</dd>
				</dl>
				<p>{featured.total} profiles found</p>
				{#if featured.directoryUrl}
					<footer class="mt-auto">
						<Button href={featured.directoryUrl} variant="outline">Explore</Button>
					</footer>
				{/if}
			</Carousel.Item>
			{#each featured.members as member}
				<Carousel.Item class="grid max-w-[316px] grid-cols-1">
					<MemberCard {member} featured />
				</Carousel.Item>
			{/each}
		</Carousel.Content>
	</Carousel.Root>
</section>
