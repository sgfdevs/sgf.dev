<script lang="ts">
	import type { Link } from '#lib/server/navigation.ts';

	let { link, classes }: { link: Link; classes: string } = $props();
</script>

<a
	href={link.href}
	data-sveltekit-reload={link.external}
	target={link.newTab ? '_blank' : undefined}
	rel={link.newTab ? 'noopener' : undefined}
	class={['inline-flex h-10 items-center rounded-[25.5px] px-6 text-[14px] font-semibold', classes]}
>
	{link.label}
</a>
