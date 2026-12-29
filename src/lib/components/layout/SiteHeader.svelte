<script lang="ts">
	import { getAccount } from '#lib/account.ts';
	import type { MenuItem } from '#lib/server/navigation.ts';
	import MobileNavigation from './MobileNavigation.svelte';
	import DesktopNavigation from './DesktopNavigation.svelte';

	let {
		homeUrl,
		siteName,
		links,
		accountLinks
	}: {
		homeUrl: string;
		siteName: string;
		links: MenuItem[];
		accountLinks: { login?: string; register?: string; profile?: string };
	} = $props();

	const navItem = [
		'group transition-[color] duration-250 ease-[ease] [&:hover]:text-sky-on-light motion-reduce:transition-none',
		'block text-[15px] font-bold tracking-[0.5px] lg:inline-block',
		'max-lg:pb-[7px] max-lg:text-left max-lg:leading-[30px]'
	];

	const account = getAccount();
	const session = $derived(account.current ?? account.previousSession);
	const logoutToken = $derived(account.current?.requestToken);
</script>

{#snippet accountNavigation()}
	{#if session?.name != null || accountLinks.login || accountLinks.register}
		<nav aria-label="Account" class={{ invisible: !session }}>
			<ul class="lg:flex lg:flex-wrap lg:gap-x-[25px] lg:gap-y-2">
				{#if session?.name != null}
					{#if accountLinks.profile}
						<li>
							<a href={accountLinks.profile} class={navItem}>
								<span class="link-sweep">{session.name}</span>
							</a>
						</li>
					{/if}
					<li>
						<form method="post" action="?/logout">
							{#if logoutToken}
								<input type="hidden" name="__RequestVerificationToken" value={logoutToken} />
							{/if}
							<button
								type="submit"
								disabled={!logoutToken}
								class={[navItem, 'uppercase lg:leading-[normal]']}
							>
								<span class="link-sweep">Logout</span>
							</button>
						</form>
					</li>
				{:else}
					{#if accountLinks.login}
						<li>
							<a href={accountLinks.login} class={navItem}><span class="link-sweep">Login</span></a>
						</li>
					{/if}
					{#if accountLinks.register}
						<li>
							<a href={accountLinks.register} class={navItem}>
								<span class="link-sweep">Sign Up</span>
							</a>
						</li>
					{/if}
				{/if}
			</ul>
		</nav>
	{/if}
{/snippet}

<header
	class="site-container flex items-center justify-between gap-6 pt-7 pb-10 [&_:focus-visible]:outline-offset-3"
>
	<a href={homeUrl} class="w-fit shrink-0 text-[15px]">
		<img
			class="inline align-baseline forced-colors:bg-logo-backing"
			src="/images/logo.svg"
			alt={siteName}
			width="124"
			height="47"
		/>
	</a>
	<MobileNavigation {links} {accountNavigation} />
	<div class="hidden text-navy uppercase lg:contents">
		<DesktopNavigation {links} />
		{@render accountNavigation()}
	</div>
</header>
