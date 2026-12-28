<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import type { Link } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';
	import NewsletterSignup from './NewsletterSignup.svelte';

	let {
		homeUrl,
		siteName,
		links,
		social,
		newsletterHeading,
		newsletterDescription
	}: {
		homeUrl: string;
		siteName: string;
		links: Link[];
		social: Link[];
		newsletterHeading?: string | null;
		newsletterDescription?: string | null;
	} = $props();

	let signupKey = $state(0);

	afterNavigate(({ type, shallow }) => {
		if (type !== 'enter' && !shallow) {
			signupKey += 1;
		}
	});
</script>

<footer class="rounded-t-card bg-[#f4f4f4] pt-[57px] pb-7.5 text-black">
	<div class="site-container flex flex-col gap-15 min-[1025px]:grid min-[1025px]:gap-0">
		<div class="min-[1025px]:min-h-[270px]">
			<a
				href={homeUrl}
				class="block w-fit hover:outline-2 hover:outline-offset-4 hover:outline-navy"
			>
				<img
					class="inline max-w-none align-baseline"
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
		<div class="order-last">
			<nav aria-label="Social" class="flex flex-wrap gap-5 text-sm leading-none font-light">
				{#each social as link}
					<NavigationLink {link} />
				{/each}
			</nav>
			<p class="my-[1em] text-body"><span class="text-[13px]">V3.0</span></p>
		</div>
		<div
			class="max-w-125 font-light text-body min-[1025px]:col-start-2 min-[1025px]:row-span-2 min-[1025px]:row-start-1 min-[1025px]:ml-auto"
		>
			<h5 class="text-2xl leading-6 text-[#153558]">{newsletterHeading}</h5>
			<p class="my-[1em]">{newsletterDescription}</p>
			{#key signupKey}
				<NewsletterSignup />
			{/key}
		</div>
	</div>
</footer>
