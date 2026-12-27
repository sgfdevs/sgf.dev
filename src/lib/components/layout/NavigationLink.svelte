<script lang="ts">
	import { page } from '$app/state';
	import type { Link } from '#lib/server/navigation.ts';

	let { link }: { link: Link } = $props();
</script>

<a
	href={link.href}
	data-sveltekit-reload={link.external ? true : undefined}
	target={link.newTab ? '_blank' : undefined}
	rel={link.newTab ? 'noopener' : undefined}
	aria-current={page.url.pathname === link.href ? 'page' : undefined}
	class="block wrap-anywhere"
>
	{link.label}
</a>
