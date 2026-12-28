<script lang="ts">
	import { page } from '$app/state';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import type { Link } from '#lib/server/navigation.ts';

	let {
		link,
		class: classes = 'block',
		...props
	}: { link: Link } & HTMLAnchorAttributes = $props();
</script>

<a
	{...props}
	href={link.href}
	data-sveltekit-reload={link.external ? true : undefined}
	target={link.newTab ? '_blank' : undefined}
	rel={link.newTab ? 'noopener' : undefined}
	aria-current={page.url.pathname === link.href ? 'page' : undefined}
	class={['group wrap-anywhere', classes]}
>
	{#if link.external && link.newTab}
		<span class="inline-flex items-center gap-3">
			<span><span class="link-sweep">{link.label}</span></span>
			<span class="shrink-0 font-icon text-xs leading-none font-black" aria-hidden="true">
				&#xf35d;
			</span>
		</span>
	{:else}
		<span class="link-sweep">{link.label}</span>
	{/if}
</a>
