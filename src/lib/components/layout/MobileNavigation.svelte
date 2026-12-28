<script lang="ts">
	import type { Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import type { MenuItem } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';

	let { links, accountNavigation }: { links: MenuItem[]; accountNavigation: Snippet } = $props();

	const headerHover =
		'transition-[color] duration-250 ease-[ease] [&:hover]:text-sky-on-light motion-reduce:transition-none';
	const navItem = [
		headerHover,
		'block pb-[7px] text-left text-[15px] leading-[30px] font-bold tracking-[0.5px]'
	];

	const desktop = new MediaQuery('(width >= 64rem)');
	let toggle = $state<HTMLButtonElement | null>(null);
	let menu = $state<HTMLDivElement | null>(null);
	let open = $state(false);
	let expanded = $state<string>();

	$effect(() => {
		if (desktop.current) {
			setOpen(false);
		}
	});

	function setOpen(value: boolean) {
		open = value;
		expanded = undefined;
	}

	function closeIfOpen(event: MouseEvent) {
		if (open) {
			event.preventDefault();
			setOpen(false);
		}
	}

	function ignoreToggle(event: PointerEvent) {
		if (event.target instanceof Node && toggle?.contains(event.target)) {
			event.preventDefault();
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
		if (event.type === 'click' && target.closest('a')) {
			setOpen(false);
		} else if (target.closest('[data-dropdown]')?.getAttribute('data-dropdown') !== expanded) {
			expanded = undefined;
		}
	}

	function escape(event: KeyboardEvent) {
		if (expanded) {
			event.preventDefault();
			menu?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
			expanded = undefined;
		}
	}
</script>

<Sheet.Root {open} onOpenChange={setOpen}>
	<Sheet.Trigger
		bind:ref={toggle}
		type="button"
		class={['group flex items-center gap-7.5 lg:hidden', headerHover]}
		onclick={closeIfOpen}
	>
		<span
			aria-hidden="true"
			class="grid size-5 auto-rows-[3px] grid-cols-2 gap-y-1 [&>span]:bg-navy [&>span]:transition-all [&>span]:duration-250 [&>span]:ease-in-out motion-reduce:[&>span]:transition-none forced-colors:[&>span]:bg-[ButtonText]"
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
		<span class="link-sweep">Menu</span>
	</Sheet.Trigger>
	<Sheet.Content
		bind:ref={menu}
		id="site-nav"
		portalProps={{ disabled: true }}
		showCloseButton={false}
		preventScroll={false}
		preventBodyPointerEvents={false}
		overlayClass="top-[125.5px] z-19 lg:hidden"
		class="top-25 z-20 block pt-9 pr-[45px] pb-[54px] pl-[86px] wrap-anywhere uppercase lg:hidden"
		onInteractOutside={ignoreToggle}
		onEscapeKeydown={escape}
		onclick={dismiss}
		onfocusin={dismiss}
	>
		<Sheet.Title class="sr-only">Menu</Sheet.Title>
		<nav aria-label="Main">
			<ul>
				{#each links as item}
					<li data-dropdown={'children' in item ? item.id : undefined}>
						{#if 'children' in item}
							<button
								type="button"
								class={[navItem, 'group uppercase']}
								aria-expanded={expanded === item.id}
								aria-controls="mobile-nav-{item.id}"
								onclick={() => toggleDropdown(item.id)}
							>
								<span class="link-sweep">{item.label}</span>
								<span
									aria-hidden="true"
									class="ml-[5px] inline-block -rotate-90 font-icon text-[10px] leading-none font-black group-aria-expanded:-rotate-180 motion-safe:transition-transform"
								>
									&#xf078;
								</span>
							</button>
							<ul
								id="mobile-nav-{item.id}"
								hidden={expanded !== item.id}
								class="max-w-[min(360px,90vw)] rounded-card bg-white pl-[1em]"
							>
								{#each item.children as child}
									<li><NavigationLink link={child} class={navItem} /></li>
								{/each}
							</ul>
						{:else}
							<NavigationLink link={item} class={navItem} />
						{/if}
					</li>
				{/each}
			</ul>
		</nav>
		{@render accountNavigation()}
		<Sheet.Close type="button" class={[navItem, 'group sr-only uppercase focus:not-sr-only']}>
			<span class="link-sweep">Close menu</span>
		</Sheet.Close>
	</Sheet.Content>
</Sheet.Root>

<style>
	@media (width < 64rem) {
		:global(#site-nav) {
			background:
				url('/images/circuitry/mobile_lines_top_left.svg') left top / auto 55px no-repeat,
				url('/images/circuitry/mobile_lines_mid_right.svg') right center / auto 56px no-repeat,
				url('/images/circuitry/mobile_lines_bottom_left.svg') left bottom 20% / auto 9px no-repeat,
				url('/images/circuitry/mobile_lines_bottom_right.svg') right bottom 10px / auto 35px
					no-repeat,
				white;
			background-attachment: local;
		}
	}
</style>
