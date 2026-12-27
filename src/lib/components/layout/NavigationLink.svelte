<script lang="ts">
	import { page } from '$app/state';
	import type { ClassValue } from 'svelte/elements';
	import type { Link } from '#lib/server/navigation.ts';

	let { link, class: classes = 'block' }: { link: Link; class?: ClassValue } = $props();
</script>

<a
	href={link.href}
	data-sveltekit-reload={link.external ? true : undefined}
	target={link.newTab ? '_blank' : undefined}
	rel={link.newTab ? 'noopener' : undefined}
	aria-current={page.url.pathname === link.href ? 'page' : undefined}
	class={['wrap-anywhere', classes]}
>
	{link.label}
</a>
