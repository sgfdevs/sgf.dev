<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import * as Table from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Table', component: Table.Root });
</script>

<Story
	name="Jobs in a narrow container"
	asChild
	play={async ({ canvas, userEvent }) => {
		const region = await canvas.findByRole('region', { name: 'Jobs' });

		await userEvent.tab();
		await expect(region).toHaveFocus();
		await userEvent.tab();
		await expect(canvas.getByRole('link', { name: 'Product Designer' })).toHaveFocus();
	}}
>
	<div class="max-w-lg p-6">
		<Table.Root containerLabel="Jobs">
			<Table.Header>
				<Table.Row>
					<Table.Head scope="col">Position</Table.Head>
					<Table.Head scope="col">Company</Table.Head>
					<Table.Head scope="col">Location</Table.Head>
					<Table.Head scope="col">Employment Type</Table.Head>
					<Table.Head scope="col">Posted</Table.Head>
					<Table.Head scope="col">Compensation</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				<Table.Row class="relative cursor-pointer hover:bg-black/[0.075]">
					<Table.Head scope="row">
						<a href="#product-designer" class="after:absolute after:inset-0">Product Designer</a>
					</Table.Head>
					<Table.Cell>Pied Piper</Table.Cell>
					<Table.Cell>Remote</Table.Cell>
					<Table.Cell>Full-time</Table.Cell>
					<Table.Cell>December 24, 2026</Table.Cell>
					<Table.Cell>$80,000 to $95,000</Table.Cell>
				</Table.Row>
			</Table.Body>
		</Table.Root>
	</div>
</Story>
