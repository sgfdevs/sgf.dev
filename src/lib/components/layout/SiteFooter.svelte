<script lang="ts">
	import type { Link } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';

	let { siteName, links, social }: { siteName: string; links: Link[]; social: Link[] } = $props();
</script>

<footer class="rounded-t-3xl bg-neutral-100 pt-14 pb-8 text-black">
	<div class="site-container flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
		<div>
			<a href="/" class="inline-block">
				<img src="/images/logo_short.svg" alt="{siteName} home" width="112" height="66" />
			</a>
			<nav aria-label="Footer" class="mt-2 flex flex-wrap gap-x-7 text-[0.9375rem] font-bold">
				{#each links as link}
					<NavigationLink {link} />
				{/each}
			</nav>
		</div>
		<nav aria-label="Social" class="flex flex-wrap gap-x-5 text-sm font-light">
			{#each social as link}
				<NavigationLink {link} />
			{/each}
		</nav>
	</div>
</footer>
