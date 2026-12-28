<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import * as NavigationMenu from '#lib/components/ui/navigation-menu/index.ts';
	import type { Link, MenuItem } from '#lib/server/navigation.ts';
	import NavigationLink from './NavigationLink.svelte';

	let { links }: { links: MenuItem[] } = $props();

	const mobile = new MediaQuery('(width < 64rem)');
	let expanded = $state('');

	$effect(() => {
		if (mobile.current) {
			closeDropdown();
		}
	});

	function closeDropdown() {
		expanded = '';
	}

	function closeOtherDropdowns(item: MenuItem) {
		if (!('children' in item) || expanded !== item.id) {
			closeDropdown();
		}
	}
</script>

{#snippet menuLink(link: Link, hidden = false)}
	<!-- Bits includes force-mounted links in arrow navigation unless they have data-disabled. -->
	<NavigationMenu.Link data-disabled={hidden || undefined} onSelect={closeDropdown}>
		{#snippet child({ props })}
			<NavigationLink {...props} {link} />
		{/snippet}
	</NavigationMenu.Link>
{/snippet}

<NavigationMenu.Root aria-label="Main" viewport={false} bind:value={expanded}>
	<NavigationMenu.List>
		{#each links as item}
			<NavigationMenu.Item
				value={'children' in item ? item.id : undefined}
				openOnHover={false}
				onfocusin={() => closeOtherDropdowns(item)}
			>
				{#if 'children' in item}
					{const hidden = $derived(expanded !== item.id)}
					<NavigationMenu.Trigger>{item.label}</NavigationMenu.Trigger>
					<NavigationMenu.Content forceMount {hidden} class="divide-y divide-[#979797]">
						{#snippet child({ props })}
							<ul {...props}>
								{#each item.children as link}
									<li class="py-[17px]">{@render menuLink(link, hidden)}</li>
								{/each}
							</ul>
						{/snippet}
					</NavigationMenu.Content>
				{:else}
					{@render menuLink(item)}
				{/if}
			</NavigationMenu.Item>
		{/each}
	</NavigationMenu.List>
</NavigationMenu.Root>
