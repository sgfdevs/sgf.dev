<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { MediaQuery } from 'svelte/reactivity';
	import type { MenuItem } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';

	let { siteName, links }: { siteName: string; links: MenuItem[] } = $props();
	let toggle: HTMLButtonElement;
	let menu: HTMLElement;
	let open = $state(false);
	const desktop = new MediaQuery('min-width: 64rem');

	function dropdown() {
		return menu.querySelector<HTMLDetailsElement>('details[open]');
	}

	function closeMenus() {
		dropdown()?.removeAttribute('open');
		open = false;
	}

	afterNavigate(closeMenus);

	$effect(() => {
		if (desktop.current) closeMenus();
	});

	function dismiss(event: Event) {
		const target = event.target;
		if (!(target instanceof Element) || toggle.contains(target)) return;
		if (!menu.contains(target) || (event.type === 'click' && target.closest('a'))) {
			closeMenus();
		} else if (!target.closest('details')) {
			dropdown()?.removeAttribute('open');
		}
	}

	function escape(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		const expanded = dropdown();
		if (expanded) {
			expanded.open = false;
			expanded.querySelector('summary')?.focus();
		} else if (open) {
			closeMenus();
			toggle.focus();
		}
	}
</script>

<svelte:window onclick={dismiss} onfocusin={dismiss} onkeydown={escape} />

<header
	class="site-container flex items-center justify-between gap-6 pt-7 pb-12 text-navy lg:grid lg:grid-cols-[1fr_auto_1fr]"
>
	<a href="/" class="w-fit shrink-0">
		<img src="/images/logo.svg" alt={siteName} width="124" height="47" />
	</a>
	<button
		bind:this={toggle}
		type="button"
		class="peer group flex items-center gap-7 lg:hidden"
		aria-controls="site-nav"
		aria-expanded={open}
		onclick={() => {
			if (open) closeMenus();
			else open = true;
		}}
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
		<div class="fixed inset-x-0 top-31 bottom-0 z-10 bg-black/70 lg:hidden"></div>
	{/if}
	<nav
		id="site-nav"
		bind:this={menu}
		aria-label="Main"
		class="fixed top-25 right-0 bottom-0 z-20 hidden w-full max-w-125 overflow-y-auto bg-white pt-9 pr-12 pb-14 pl-21 text-[0.9375rem] leading-[30px] font-bold tracking-[0.5px] wrap-anywhere uppercase peer-aria-expanded:block lg:static lg:block lg:max-w-none lg:overflow-visible lg:p-0 max-lg:[&_a]:pb-2 [&_a:hover]:text-sky-blue"
	>
		<ul class="lg:flex lg:flex-wrap lg:items-center lg:gap-x-[3.5vw] lg:gap-y-2">
			{#each links as item}
				<li class="relative">
					{#if 'children' in item}
						<details name="navigation" class="group">
							<summary
								class="flex w-fit items-center gap-2 transition-colors hover:text-sky-blue max-lg:pb-2"
							>
								{item.label}
								<span
									aria-hidden="true"
									class="-rotate-90 font-icon text-[10px] font-black group-open:rotate-180 lg:rotate-0 lg:text-[15px]"
								>
									&#xf078;
								</span>
							</summary>
							<ul
								class="pl-4 lg:absolute lg:top-full lg:left-1/2 lg:mt-4 lg:w-max lg:max-w-90 lg:-translate-x-1/2 lg:divide-y lg:divide-[#979797] lg:rounded-3xl lg:bg-white lg:px-10 lg:text-center lg:shadow-[5px_5px_20px_rgba(0,0,0,0.5)]"
							>
								{#each item.children as child}
									<li class="lg:py-4"><NavigationLink link={child} /></li>
								{/each}
							</ul>
						</details>
					{:else}
						<NavigationLink link={item} />
					{/if}
				</li>
			{/each}
		</ul>
	</nav>
</header>

<style>
	@media (width >= 64rem) {
		li:last-child > details > ul {
			left: auto;
			right: 0;
			translate: none;
		}
	}

	@media (width < 64rem) {
		nav {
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
