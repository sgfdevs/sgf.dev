<script lang="ts">
	import '../app.css';
	import SiteHeader from '#lib/components/layout/SiteHeader.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	{#if !data.searchIndexingEnabled}
		<meta name="robots" content="noindex, nofollow" />
	{/if}
</svelte:head>

<div class="flex min-h-screen flex-col">
	<SiteHeader homeUrl={data.homeUrl} siteName={data.siteName} links={data.navigation.main} />
	<main class="flex flex-1 flex-col">
		{@render children()}
	</main>
	<SiteFooter
		homeUrl={data.homeUrl}
		siteName={data.siteName}
		links={data.navigation.footer}
		social={data.navigation.social}
		newsletterHeading={data.newsletterHeading}
		newsletterDescription={data.newsletterDescription}
	/>
</div>
