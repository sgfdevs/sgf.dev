<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { richard } from '../../../../../tests/fixtures/storybook/members.ts';
	import * as Card from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Card', component: Card.Root });
</script>

<Story
	name="Upcoming presentation"
	asChild
	parameters={{
		a11y: { config: { rules: [{ id: 'color-contrast', selector: ':not(figcaption > div)' }] } }
	}}
>
	<section class="p-6">
		<Card.Root class="max-w-[316px]">
			<Card.Image square src={richard.image} alt={richard.name} tags={richard.tags} />
			<Card.Content>
				<Card.Header>
					<Card.Title>Middle-Out: How We Beat Nucleus</Card.Title>
					<Card.Description>{richard.name}</Card.Description>
					<Card.Description>Dev Night</Card.Description>
				</Card.Header>
				<Card.Footer>
					<Button href="#middle-out" variant="outline" size="sm">Details</Button>
				</Card.Footer>
			</Card.Content>
		</Card.Root>
	</section>
</Story>
