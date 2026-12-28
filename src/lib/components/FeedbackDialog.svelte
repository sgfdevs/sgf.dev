<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';

	let {
		title,
		error = false,
		children
	}: { title: string; error?: boolean; children: Snippet } = $props();
</script>

<Dialog.Content>
	<Dialog.Header>
		<Dialog.Title class={error ? 'text-destructive' : undefined}>{title}</Dialog.Title>
		<Dialog.Description>{@render children()}</Dialog.Description>
	</Dialog.Header>
	<Dialog.Footer>
		<Dialog.Close>
			{#snippet child({ props })}
				<Button {...props} variant="inverse">OK</Button>
			{/snippet}
		</Dialog.Close>
	</Dialog.Footer>
</Dialog.Content>
