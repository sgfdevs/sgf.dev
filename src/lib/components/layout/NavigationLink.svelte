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
	<span class="link-sweep">{link.label}</span>
</a>
