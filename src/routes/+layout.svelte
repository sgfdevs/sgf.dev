<script lang="ts">
	import '../app.css';
	import SiteHeader from '#lib/components/layout/SiteHeader.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	function restorePage(event: PageTransitionEvent) {
		if (event.persisted) {
			window.location.replace(window.location.href);
		}
	}
</script>

<svelte:window onpageshow={restorePage} />

<svelte:head>
	{#if !data.searchIndexingEnabled}
		<meta name="robots" content="noindex, nofollow" />
	{/if}
</svelte:head>

<div class="flex min-h-screen flex-col">
	<SiteHeader
		homeUrl={data.homeUrl}
		siteName={data.siteName}
		links={data.navigation.main}
		accountLinks={data.accountLinks}
		memberName={data.memberName}
		requestToken={data.requestToken}
	/>
	<main class="flex flex-1 flex-col">
		{@render children()}
	</main>
	<SiteFooter
		homeUrl={data.homeUrl}
		siteName={data.siteName}
		links={data.navigation.footer}
		social={data.navigation.social}
	/>
</div>
