<script lang="ts">
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import type { MemberCardData } from '#lib/server/pages/directory.ts';

	let { member, featured = false }: { member: MemberCardData; featured?: boolean } = $props();
	const imageAlt = $derived(featured ? member.name : `${member.name} Profile Image`);
</script>

{#if member.href}
	<a
		href={member.href}
		class="member-card relative isolate block rounded-card focus-visible:outline-none [&_figure]:-z-1"
	>
		{@render card()}
	</a>
{:else}
	{@render card()}
{/if}

{#snippet card()}
	<Card.Root class="flex h-full flex-col border-divider wrap-anywhere">
		<Card.Image
			square
			src={member.image}
			alt={member.href ? '' : imageAlt}
			loading={featured ? undefined : 'lazy'}
			tags={member.tags}
		/>
		<Card.Content class="flex grow flex-col">
			<Card.Header class="grow">
				<Card.Title>{member.name}</Card.Title>
				<Card.Description>{member.location}</Card.Description>
			</Card.Header>
			{#if member.href}
				<Card.Footer>
					<span
						class={[buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full justify-center']}
					>
						<span>Profile</span>
					</span>
				</Card.Footer>
			{/if}
		</Card.Content>
	</Card.Root>
{/snippet}

<style>
	.member-card:focus-visible::after {
		content: '';
		position: absolute;
		inset: 0;
		border: 5px solid var(--color-white);
		border-radius: inherit;
		outline: 2px solid var(--color-navy);
		outline-offset: -3px;
		pointer-events: none;

		@media (forced-colors: active) {
			forced-color-adjust: none;
			border-color: Canvas;
			outline-color: CanvasText;
		}
	}
</style>
