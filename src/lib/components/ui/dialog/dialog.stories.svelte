<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import FeedbackDialog from '#lib/components/FeedbackDialog.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import { confirmation, signupError } from '#lib/newsletter.ts';
	import * as Dialog from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Dialog', component: Dialog.Root });
</script>

<Story name="Newsletter feedback" asChild>
	<div class="flex flex-wrap gap-4 p-6">
		<Dialog.Root>
			<Dialog.Trigger class={buttonVariants({ variant: 'outline' })}>
				<span>Check your email</span>
			</Dialog.Trigger>
			<FeedbackDialog title="Check your email">{confirmation}</FeedbackDialog>
		</Dialog.Root>
		<Dialog.Root>
			<Dialog.Trigger class={buttonVariants({ variant: 'outline' })}>
				<span>Whoops</span>
			</Dialog.Trigger>
			<FeedbackDialog title="Whoops" error>{signupError}</FeedbackDialog>
		</Dialog.Root>
	</div>
</Story>
