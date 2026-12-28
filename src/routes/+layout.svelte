<script lang="ts">
	import '../app.css';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { setAccount, type AccountState } from '#lib/account.ts';
	import SiteHeader from '#lib/components/layout/SiteHeader.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import type { LayoutProps } from './$types';
	import type { PageData } from './[...path]/$types';

	let { data, children }: LayoutProps = $props();

	const account = $state<AccountState>({ unavailable: false });
	setAccount(account);

	let pending: AbortController | undefined;

	function clearAccount() {
		pending?.abort();
		account.current = undefined;
		account.unavailable = false;
	}

	async function loadAccount() {
		const form: PageData['account'] = page.data['account'];
		let endpoint = '/api/account';
		if (page.data['profileEditor']) {
			endpoint = '/api/account?profile';
		} else if (form && !form.disabled && !form.invalidLink) {
			endpoint = `/api/account?form=${form.kind}`;
		}
		const controller = new AbortController();
		pending = controller;

		try {
			const response = await fetch(endpoint, { cache: 'no-store', signal: controller.signal });
			if (!response.ok) {
				throw new Error('Accounts are temporarily unavailable');
			}
			const current = await response.json();
			if (!controller.signal.aborted) {
				account.current = current;
			}
		} catch {
			if (!controller.signal.aborted) {
				account.unavailable = true;
			}
		}
	}

	function restorePage(event: PageTransitionEvent) {
		if (event.persisted) {
			void loadAccount();
		}
	}

	onNavigate(clearAccount);
	afterNavigate(loadAccount);
</script>

<svelte:window onpagehide={clearAccount} onpageshow={restorePage} />

<svelte:head>
	{#if !data.searchIndexingEnabled}
		<meta name="robots" content="noindex, nofollow" />
	{/if}
</svelte:head>

<div class="relative flex min-h-screen flex-col">
	<SiteHeader
		homeUrl={data.homeUrl}
		siteName={data.siteName}
		links={data.navigation.main}
		accountLinks={data.accountLinks}
	/>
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
