<script lang="ts">
	import { Button, type ButtonSize, type ButtonVariant } from '#lib/components/ui/button/index.ts';
	import type { Link } from '#lib/server/navigation.ts';

	let { link, variant, size }: { link: Link; variant?: ButtonVariant; size?: ButtonSize } =
		$props();
</script>

<Button
	{variant}
	{size}
	href={link.href}
	data-sveltekit-reload={link.external}
	target={link.newTab ? '_blank' : undefined}
	rel={link.newTab ? 'noopener' : undefined}
>
	{link.label}
</Button>
