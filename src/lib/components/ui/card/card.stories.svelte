<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { richard } from '../../../../../tests/fixtures/storybook/members.ts';
	import piedPiper from '../../../../../tests/fixtures/storybook/pied-piper.svg?url';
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

<Story
	name="Founding sponsor"
	asChild
	parameters={{
		a11y: {
			config: {
				rules: [{ id: 'color-contrast', selector: ':not(figcaption):not(dd > a[href="#website"])' }]
			}
		}
	}}
>
	<section class="bg-navy p-6">
		<Card.Root class="max-w-[316px] border-0">
			<Card.Image href="#pied-piper" src={piedPiper} alt="Pied Piper" tags="Founding Sponsor" />
			<Card.Content as="dl">
				<Card.Title><a href="#pied-piper">Pied Piper</a></Card.Title>
				<Card.Description class="font-light text-[#6f9dca]">
					<a href="#website">piedpiper.example.test</a>
				</Card.Description>
			</Card.Content>
		</Card.Root>
	</section>
</Story>
