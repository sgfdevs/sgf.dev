<script lang="ts">
	import { getAccount } from '#lib/account.ts';
	import type { MenuItem } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';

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

	const account = getAccount();
	const session = $derived(account.current);

	let toggle: HTMLButtonElement;
	let menu: HTMLElement;
	let open = $state(false);
	let expanded = $state<string>();

	function closeMenus() {
		expanded = undefined;
		open = false;
	}

	function toggleMenu() {
		if (open) {
			closeMenus();
		} else {
			open = true;
		}
	}

	function toggleDropdown(id: string) {
		expanded = expanded === id ? undefined : id;
	}

	function dismiss(event: Event) {
		const target = event.target;
		if (!(target instanceof Element)) {
			return;
		}
		if (toggle.contains(target)) {
			expanded = undefined;
		} else if (!menu.contains(target) || (event.type === 'click' && target.closest('a'))) {
			closeMenus();
		} else if (target.closest('[data-dropdown]')?.getAttribute('data-dropdown') !== expanded) {
			expanded = undefined;
		}
	}

	function escape(event: KeyboardEvent) {
		if (event.key !== 'Escape') {
			return;
		}
		if (expanded) {
			menu.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
			expanded = undefined;
		} else if (open) {
			closeMenus();
			toggle.focus();
		}
	}
</script>

<svelte:window onclick={dismiss} onfocusin={dismiss} onkeydown={escape} />

<header
	class="site-container flex items-center justify-between gap-6 pt-7 pb-10 [&_:focus-visible]:outline-offset-3"
>
	<a href={homeUrl} class="w-fit shrink-0 text-[15px]">
		<img
			class="inline align-baseline"
			src="/images/logo.svg"
			alt={siteName}
			width="124"
			height="47"
		/>
	</a>
	<button
		bind:this={toggle}
		type="button"
		class="peer group flex items-center gap-7.5 lg:hidden"
		aria-controls="site-nav"
		aria-expanded={open}
		onclick={toggleMenu}
	>
		<span
			aria-hidden="true"
			class="grid size-5 auto-rows-[3px] grid-cols-2 gap-y-1 [&>span]:bg-navy [&>span]:transition-all [&>span]:duration-250 [&>span]:ease-in-out"
		>
			<span
				class="group-aria-expanded:translate-x-0.5 group-aria-expanded:translate-y-[3px] group-aria-expanded:rotate-45"
			></span>
			<span class="group-aria-expanded:translate-y-[3px] group-aria-expanded:-rotate-45"></span>
			<span class="group-aria-expanded:-translate-x-full group-aria-expanded:opacity-0"></span>
			<span class="group-aria-expanded:translate-x-full group-aria-expanded:opacity-0"></span>
			<span
				class="group-aria-expanded:translate-x-0.5 group-aria-expanded:-translate-y-[3px] group-aria-expanded:-rotate-45"
			></span>
			<span
				class="group-aria-expanded:w-[13px] group-aria-expanded:-translate-x-0.5 group-aria-expanded:-translate-y-1 group-aria-expanded:rotate-45"
			></span>
		</span>
		Menu
	</button>
	{#if open}
		<div class="fixed inset-x-0 top-[125.5px] bottom-0 z-[19] bg-black/70 lg:hidden"></div>
	{/if}
	<div
		id="site-nav"
		bind:this={menu}
		class="fixed top-25 right-0 bottom-0 z-20 hidden w-full max-w-125 overflow-y-auto bg-white pt-9 pr-[45px] pb-[54px] pl-[86px] text-navy uppercase max-lg:wrap-anywhere max-lg:peer-aria-expanded:block lg:contents"
	>
		<nav aria-label="Main">
			<ul class="lg:flex lg:flex-wrap lg:gap-x-[3.5vw] lg:gap-y-2">
				{#each links as item}
					<li class="relative" data-dropdown={'children' in item ? item.id : undefined}>
						{#if 'children' in item}
							<button
								type="button"
								class="group"
								aria-expanded={expanded === item.id}
								aria-controls="nav-{item.id}"
								onclick={() => toggleDropdown(item.id)}
							>
								{item.label}
								<span
									aria-hidden="true"
									class="ml-[5px] inline-block -rotate-90 font-icon text-[10px] leading-none font-black group-aria-expanded:rotate-180 lg:rotate-0 lg:text-[15px]"
								>
									&#xf078;
								</span>
							</button>
							<ul
								id="nav-{item.id}"
								hidden={expanded !== item.id}
								class="max-w-[min(360px,90vw)] rounded-[27px] bg-white pl-[1em] lg:absolute lg:top-full lg:left-1/2 lg:z-100 lg:mt-[15px] lg:w-max lg:-translate-x-1/2 lg:divide-y lg:divide-[#979797] lg:px-[42px] lg:text-center lg:shadow-[5px_5px_20px_rgba(0,0,0,0.5)]"
							>
								{#each item.children as child}
									<li class="lg:py-[17px]"><NavigationLink link={child} /></li>
								{/each}
							</ul>
						{:else}
							<NavigationLink link={item} />
						{/if}
					</li>
				{/each}
			</ul>
		</nav>
		{#if session?.name != null || accountLinks.login || accountLinks.register}
			<nav aria-label="Account" class={{ invisible: !session }}>
				<ul class="lg:flex lg:flex-wrap lg:gap-x-[25px] lg:gap-y-2">
					{#if session?.name != null}
						{#if accountLinks.profile}
							<li><a href={accountLinks.profile}>{session.name}</a></li>
						{/if}
						<li>
							<form method="post" action="?/logout">
								<input
									type="hidden"
									name="__RequestVerificationToken"
									value={session.requestToken}
								/>
								<button type="submit">Logout</button>
							</form>
						</li>
					{:else}
						{#if accountLinks.login}
							<li><a href={accountLinks.login}>Login</a></li>
						{/if}
						{#if accountLinks.register}
							<li><a href={accountLinks.register}>Sign Up</a></li>
						{/if}
					{/if}
				</ul>
			</nav>
		{/if}
	</div>
</header>

<style>
	nav :global(a),
	nav button {
		display: inline-block;
		font-size: 15px;
		font-weight: 700;
		letter-spacing: 0.5px;
	}

	nav button {
		line-height: normal;
		text-transform: uppercase;
	}

	header :global(a),
	button {
		transition: color 0.25s ease;
	}

	header :global(a:hover),
	button:hover {
		color: var(--color-sky-blue);
	}

	@media (width < 64rem) {
		nav :global(a),
		nav button {
			display: block;
			padding-bottom: 7px;
			line-height: 30px;
			text-align: left;
		}

		#site-nav {
			background:
				url('/images/circuitry/mobile_lines_top_left.svg') left top / auto 55px no-repeat,
				url('/images/circuitry/mobile_lines_mid_right.svg') right center / auto 56px no-repeat,
				url('/images/circuitry/mobile_lines_bottom_left.svg') left bottom 20% / auto 9px no-repeat,
				url('/images/circuitry/mobile_lines_bottom_right.svg') right bottom 10px / auto 35px
					no-repeat,
				white;
			background-attachment: local;
			box-shadow: 0 20px 20px rgb(43 156 218 / 25%);
		}
	}
</style>
