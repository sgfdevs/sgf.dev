<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import MemberCard from '#lib/components/members/MemberCard.svelte';
	import { members } from '../../../../../tests/fixtures/storybook/members.ts';
	import * as Carousel from './index.ts';

	const { Story } = defineMeta({ title: 'UI/Carousel', component: Carousel.Root });
</script>

<Story
	name="Directory cards"
	asChild
	parameters={{
		a11y: { config: { rules: [{ id: 'color-contrast', selector: ':not(figcaption > div)' }] } }
	}}
>
	<section class="max-w-4xl p-6">
		<Carousel.Root
			aria-label="Professional Directory"
			opts={{
				align: 'start',
				breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } }
			}}
		>
			<Carousel.Previous aria-label="Scroll left" />
			<Carousel.Next aria-label="Scroll right" />
			<Carousel.Content class="mx-[50px]">
				{#each members.slice(1, 5) as member}
					<Carousel.Item class="grid max-w-[316px] grid-cols-1">
						<MemberCard {member} featured />
					</Carousel.Item>
				{/each}
			</Carousel.Content>
		</Carousel.Root>
	</section>
</Story>
