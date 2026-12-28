<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { Badge } from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Badge', component: Badge });
</script>

<Story name="Linked and static skills" asChild>
	<div class="flex flex-wrap gap-2 p-6">
		<Badge href="#csharp">C#</Badge>
		<Badge variant="outline">Design</Badge>
	</div>
</Story>
