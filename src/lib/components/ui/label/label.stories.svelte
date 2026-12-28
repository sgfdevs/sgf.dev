<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { Field } from '#lib/components/ui/field/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Label', component: Label, render: template });
</script>

{#snippet template()}
	<div class="p-6">
		<Field class="max-w-[675px]">
			<Label for="ChallengeQuestion">
				Null Check
				<span class="font-light">(What is the Springfield, MO Airport Code?)</span>
			</Label>
			<Input id="ChallengeQuestion" required />
		</Field>
	</div>
{/snippet}

<Story name="Registration question" />
