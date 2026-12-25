<script lang="ts">
	import { page } from '$app/state';
	import type { Link } from '#lib/server/navigation.ts';

	let { link }: { link: Link } = $props();
</script>

<a
	href={link.href}
	target={link.newTab ? '_blank' : undefined}
	rel={link.newTab ? 'noopener' : undefined}
	aria-current={page.url.pathname === link.href ? 'page' : undefined}
	class="block py-1.5 wrap-anywhere transition-colors"
>
	{link.label}
</a>
