<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';

	let {
		title,
		error = false,
		onCloseAutoFocus,
		children
	}: {
		title: string;
		error?: boolean;
		onCloseAutoFocus?: (event: Event) => void;
		children: Snippet;
	} = $props();
</script>

<Dialog.Content {onCloseAutoFocus}>
	<Dialog.Header>
		<Dialog.Title class={error ? 'text-destructive' : undefined}>{title}</Dialog.Title>
		<Dialog.Description>{@render children()}</Dialog.Description>
	</Dialog.Header>
	<Dialog.Footer>
		<Dialog.Close>
			{#snippet child({ props })}
				<Button {...props}>OK</Button>
			{/snippet}
		</Dialog.Close>
	</Dialog.Footer>
</Dialog.Content>
