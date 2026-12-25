<script lang="ts">
	import '../app.css';
	import SiteHeader from '#lib/components/layout/SiteHeader.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<div class="flex min-h-dvh flex-col">
	<a
		href="#main"
		class="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-white focus:p-3"
	>
		Skip to content
	</a>
	<SiteHeader siteName={data.siteName} links={data.navigation.main} />
	<main id="main" tabindex="-1" class="flex flex-1 flex-col">
		{@render children()}
	</main>
	<SiteFooter
		siteName={data.siteName}
		links={data.navigation.footer}
		social={data.navigation.social}
	/>
</div>
