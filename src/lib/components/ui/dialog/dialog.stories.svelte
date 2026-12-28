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
				Check your email
			</Dialog.Trigger>
			<FeedbackDialog title="Check your email" success>{confirmation}</FeedbackDialog>
		</Dialog.Root>
		<Dialog.Root>
			<Dialog.Trigger class={buttonVariants({ variant: 'outline' })}>Whoops</Dialog.Trigger>
			<FeedbackDialog title="Whoops" success={false}>{signupError}</FeedbackDialog>
		</Dialog.Root>
	</div>
</Story>
