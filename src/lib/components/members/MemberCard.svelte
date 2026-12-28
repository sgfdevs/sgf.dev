<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import type { MemberCardData } from '#lib/server/pages/directory.ts';

	let { member, featured = false }: { member: MemberCardData; featured?: boolean } = $props();
</script>

<Card.Root>
	<Card.Image
		square
		src={member.image}
		alt={featured ? member.name : `${member.name} Profile Image`}
		href={member.href}
		loading={featured ? undefined : 'lazy'}
		tags={member.tags}
	/>
	<Card.Content>
		<Card.Header>
			<Card.Title>
				{#if featured && member.href}
					<a href={member.href}>{member.name}</a>
				{:else}
					{member.name}
				{/if}
			</Card.Title>
			<Card.Description>{member.location}</Card.Description>
		</Card.Header>
		{#if member.href}
			<Card.Footer>
				<Button href={member.href} variant="outline" size="sm">Profile</Button>
			</Card.Footer>
		{/if}
	</Card.Content>
</Card.Root>
