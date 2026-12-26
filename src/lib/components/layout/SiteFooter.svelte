<script lang="ts">
	import type { Link } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';

	let {
		homeUrl,
		siteName,
		links,
		social
	}: { homeUrl: string; siteName: string; links: Link[]; social: Link[] } = $props();
</script>

<footer class="rounded-t-[27px] bg-[#f4f4f4] pt-[57px] pb-7.5 text-black">
	<div class="site-container flex flex-col gap-15 min-[1025px]:gap-0">
		<div class="min-[1025px]:min-h-[270px]">
			<a href={homeUrl} class="block w-fit">
				<img
					class="inline align-baseline"
					src="/images/logo_short.svg"
					alt={siteName}
					width="112"
					height="66"
				/>
			</a>
			<nav
				aria-label="Footer"
				class="mt-2.5 flex flex-wrap gap-7.5 text-[0.9375rem] leading-none font-bold"
			>
				{#each links as link}
					<NavigationLink {link} />
				{/each}
			</nav>
		</div>
		<div>
			<nav
				aria-label="Social"
				class="flex flex-wrap gap-5 text-sm leading-none font-light [&_a:hover]:underline"
			>
				{#each social as link}
					<NavigationLink {link} />
				{/each}
			</nav>
			<p class="my-[1em] text-body"><span class="text-[13px]">V3.0</span></p>
		</div>
	</div>
</footer>
