<script lang="ts">
	import '../app.css';
	import { init, track } from '@plausible-analytics/tracker';
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { setAccount, type AccountState } from '#lib/account.ts';
	import SiteHeader from '#lib/components/layout/SiteHeader.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import type { LayoutProps } from './$types';
	import type { PageData } from './[...path]/$types';

	let { data, children }: LayoutProps = $props();

	const account = $state<AccountState>({ unavailable: false, clear: clearAccount });
	setAccount(account);

	let pending: AbortController | undefined;
	let attemptedLoginRedirect = false;

	function clearAccount() {
		pending?.abort();
		account.current = undefined;
		account.previousSession = undefined;
		account.unavailable = false;
	}

	async function loadAccount() {
		const form: PageData['account'] = page.data['account'];
		const profileEditor = page.data['profileEditor'];
		if (!profileEditor) {
			attemptedLoginRedirect = false;
		}

		let endpoint = '/api/account';
		if (profileEditor) {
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
			if (controller.signal.aborted) {
				return;
			}
			account.previousSession = undefined;
			account.current = current;

			if (current.name !== null) {
				attemptedLoginRedirect = false;
				return;
			}

			const login = data.accountLinks.login;
			if (!profileEditor || !login || navigating.to || attemptedLoginRedirect) {
				return;
			}

			const loginPath = new URL(login, page.url.origin).pathname;
			if (loginPath !== page.url.pathname && `${loginPath}/` !== page.url.pathname) {
				attemptedLoginRedirect = true;
				void goto(login, { replace: true });
			}
		} catch {
			if (!controller.signal.aborted) {
				account.previousSession = undefined;
				account.unavailable = true;
			}
		}
	}

	function externalReferrer() {
		if (!document.referrer) {
			return null;
		}

		let referrer: URL;
		try {
			referrer = new URL(document.referrer);
		} catch {
			return null;
		}

		const external =
			['http:', 'https:'].includes(referrer.protocol) &&
			!/(^|\.)sgf\.dev\.?$/.test(referrer.hostname);
		return external ? referrer.origin : null;
	}

	let analyticsInitialized = false;

	function visitPage(previousPath?: string) {
		void loadAccount();
		if (location.origin !== data.analyticsOrigin || previousPath === page.url.pathname) {
			return;
		}

		if (!analyticsInitialized) {
			const referrer = externalReferrer();

			init({
				domain: 'sgf.dev',
				endpoint: 'https://plausible.sgf.dev/api/event',
				autoCapturePageviews: false,
				logging: false,
				transformRequest(payload) {
					if (payload.n !== 'pageview' || payload.p || payload.$) {
						return null;
					}
					const accountPage = page.data['account'] || page.data['contentType'] === 'profile';
					if (page.status !== 200 || accountPage || page.data['profile']) {
						return null;
					}
					return { ...payload, u: data.pageUrl, r: referrer };
				}
			});
			analyticsInitialized = true;
		}

		// Plausible ends engagement on the previous page even when transformRequest rejects this view.
		track('pageview', {});
	}

	function restorePage(event: PageTransitionEvent) {
		if (event.persisted) {
			visitPage();
		}
	}

	onNavigate(() => {
		const session = account.current ?? account.previousSession;
		clearAccount();
		if (session) {
			account.previousSession = {
				name: session.name,
				requestToken: session.name === null ? null : session.requestToken
			};
		}
	});
	afterNavigate(({ from }) => visitPage(from?.url.pathname));
</script>

<svelte:window onpagehide={clearAccount} onpageshow={restorePage} />

<svelte:head>
	{#if !data.searchIndexingEnabled}
		<meta name="robots" content="noindex, nofollow" />
	{/if}
</svelte:head>

<div class="relative flex min-h-screen flex-col">
	<a
		href="#main-content"
		class="fixed top-3 left-3 z-50 bg-white px-4 py-2 font-bold text-navy not-focus:sr-only"
	>
		Skip to main content
	</a>
	<SiteHeader
		homeUrl={data.homeUrl}
		siteName={data.siteName}
		links={data.navigation.main}
		accountLinks={data.accountLinks}
	/>
	<main
		id="main-content"
		tabindex="-1"
		class="flex flex-1 flex-col focus-visible:-outline-offset-2"
	>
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
