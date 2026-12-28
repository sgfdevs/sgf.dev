<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { Field, FieldGroup } from '#lib/components/ui/field/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Input } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Input', component: Input, render: template });
</script>

{#snippet template()}
	<div class="p-6">
		<FieldGroup class="max-w-[675px]">
			<Field>
				<Label for="Email">Email</Label>
				<Input id="Email" type="email" value="richard@example.test" disabled />
			</Field>
			<Field>
				<Label for="FirstName">First Name</Label>
				<Input id="FirstName" value="Richard" />
			</Field>
		</FieldGroup>
	</div>
{/snippet}

<Story name="Disabled and editable profile inputs" />
