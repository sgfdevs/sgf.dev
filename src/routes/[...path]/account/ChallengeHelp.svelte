<script lang="ts">
	import FeedbackDialog from '#lib/components/FeedbackDialog.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
</script>

<Dialog.Root>
	<Dialog.Trigger class="control-link font-light">Need Help?</Dialog.Trigger>
	<FeedbackDialog title="The answer is SGF">
		This is an attempt to crack down on spam submissions. Hopefully it works and you are not a robot
		sniffing out the answer to this riddle. Welp. See ya later.
	</FeedbackDialog>
</Dialog.Root>
