<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { MediaQuery } from 'svelte/reactivity';
	import Icon from '../Icon.svelte';
	import type { MenuItem } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';

	let { siteName, links }: { siteName: string; links: MenuItem[] } = $props();
	let mobile: HTMLDialogElement;
	let expanded: HTMLDetailsElement | undefined;
	const desktop = new MediaQuery('min-width: 64rem');

	function collapse() {
		if (expanded) expanded.open = false;
	}

	function closeMenus() {
		collapse();
		mobile.close();
	}

	afterNavigate(closeMenus);

	$effect(() => {
		if (desktop.current) closeMenus();
	});

	function dismiss(event: Event) {
		if (event.target instanceof Node && !expanded?.contains(event.target)) collapse();
	}

	function escape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !expanded?.open) return;
		event.preventDefault();
		expanded.querySelector('summary')?.focus();
		collapse();
	}
</script>

<svelte:window onpointerdown={dismiss} onfocusin={dismiss} onkeydown={escape} />

{#snippet logo()}
	<a href="/" class="w-fit shrink-0">
		<img src="/images/logo.svg" alt="{siteName} home" width="124" height="47" />
	</a>
{/snippet}

{#snippet menu()}
	<nav
		aria-label="Main"
		class="text-[0.9375rem] font-bold tracking-wide wrap-anywhere uppercase [&_a:hover]:text-sky-blue"
	>
		<ul class="lg:flex lg:flex-wrap lg:items-center lg:gap-x-[3.5vw] lg:gap-y-2">
			{#each links as item}
				<li class="relative">
					{#if 'children' in item}
						<details
							name="navigation"
							class="group"
							ontoggle={(event) => {
								if (event.currentTarget.open) expanded = event.currentTarget;
							}}
						>
							<summary
								class="flex w-fit items-center gap-2 py-1.5 transition-colors hover:text-sky-blue"
							>
								{item.label}
								<span class="text-xs group-open:rotate-180">
									<Icon name="chevron-down" />
								</span>
							</summary>
							<ul
								class="pl-4 lg:absolute lg:top-full lg:left-1/2 lg:z-20 lg:mt-2 lg:w-max lg:max-w-90 lg:-translate-x-1/2 lg:divide-y lg:divide-neutral-400 lg:rounded-3xl lg:bg-white lg:px-10 lg:text-center lg:shadow-xl lg:shadow-black/30"
							>
								{#each item.children as child}
									<li class="lg:py-3"><NavigationLink link={child} /></li>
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
{/snippet}

<header
	class="site-container flex items-center justify-between gap-6 pt-7 pb-12 text-navy lg:grid lg:grid-cols-[1fr_auto_1fr]"
>
	{@render logo()}
	<div class="hidden min-w-0 lg:block">{@render menu()}</div>
	<button
		type="button"
		class="flex items-center gap-5 py-2 lg:hidden"
		aria-haspopup="dialog"
		onclick={() => mobile.showModal()}
	>
		<Icon name="bars" /> Menu
	</button>
</header>

<dialog
	bind:this={mobile}
	aria-label="Main menu"
	closedby="any"
	onclose={collapse}
	class="ml-auto h-dvh max-h-none w-full max-w-125 bg-white text-navy backdrop:bg-black/70"
>
	<div class="flex items-center justify-between px-8 pt-7 pb-6">
		{@render logo()}
		<button type="button" class="flex items-center gap-5 py-2" onclick={closeMenus}>
			<Icon name="times" /> Close
		</button>
	</div>
	<div class="drawer pt-9 pr-12 pb-14 pl-21">
		{@render menu()}
	</div>
</dialog>

<style>
	@media (width >= 64rem) {
		li:last-child > details > ul {
			left: auto;
			right: 0;
			translate: none;
		}
	}

	.drawer {
		min-height: calc(100dvh - 6.25rem);
		background:
			url('/images/circuitry/mobile_lines_top_left.svg') left top / auto 55px no-repeat,
			url('/images/circuitry/mobile_lines_mid_right.svg') right center / auto 56px no-repeat,
			url('/images/circuitry/mobile_lines_bottom_left.svg') left bottom 20% / auto 9px no-repeat,
			url('/images/circuitry/mobile_lines_bottom_right.svg') right bottom 10px / auto 35px no-repeat;
	}
</style>
