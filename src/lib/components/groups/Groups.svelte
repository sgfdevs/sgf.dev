<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { markdownLinks } from '#lib/markdown-links.ts';
	import type { GroupsData } from '#lib/server/pages/groups.ts';

	let { groups }: { groups: GroupsData } = $props();
</script>

<div
	class={[
		"min-h-[240px] rounded-card bg-navy bg-[url('/images/circuitry/header.svg')] bg-[position:max(112%,380px)] bg-no-repeat pt-[90px] max-[500px]:bg-[position:112%_170px]",
		{ overlap: groups[0]?.image }
	]}
>
	<h1 class="mx-auto max-w-[1200px] font-normal max-lg:px-[30px]">
		<img src="/images/headlines/groups.svg" class="inline align-baseline" alt="Groups" />
	</h1>
</div>

<div
	class="listing mx-auto mb-[50px] grid w-full max-w-[1230px] grid-cols-1 gap-[60px] wrap-anywhere md:px-[30px]"
>
	{#each groups as group}
		<section>
			<div class="photo">
				{#if group.image}
					<img class="inline rounded-card align-baseline" src={group.image} alt={group.name} />
				{/if}
			</div>
			<div class="max-md:px-[30px]">
				<h2 class="mt-[0.83em] text-[36px] leading-10 text-[#153558]">{group.name}</h2>
				<h3 class="my-4">What we're about</h3>
				<div
					class="editorial [&_p]:text-black [&_p_a]:text-black"
					{@attach markdownLinks(group.about)}
				>
					{@html group.about}
				</div>
				<Button href={group.href}>Group Details</Button>
				{#if group.leaders}
					<dl class="mt-[14px] flex flex-wrap">
						<dt class="w-full shrink-0">Group Leaders</dt>
						{#each group.leaders as leader}
							<dd class="mr-4 last:mr-0">
								{#snippet portrait()}
									<img
										class="inline size-24 rounded-card object-cover align-baseline grayscale"
										src={leader.image}
										alt={leader.name}
									/>
									<span class="block text-[14px] leading-[21px] font-bold text-[#153558]">
										<span class={{ 'link-sweep': leader.href }}>{leader.label}</span>
									</span>
								{/snippet}
								{#if leader.href}
									<a class="block rounded-t-card rounded-b-sm" href={leader.href}>
										{@render portrait()}
									</a>
								{:else}
									{@render portrait()}
								{/if}
							</dd>
						{/each}
					</dl>
				{/if}
			</div>
		</section>
	{/each}
</div>

<style>
	.overlap {
		min-height: 440px;
	}

	.overlap + .listing {
		margin-top: -200px;

		section:first-child .photo {
			min-height: 200px;
		}
	}

	@media (700px <= width <= 768px) or (width >= 1228px) {
		.listing:has(> section:nth-child(2)) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.overlap + .listing section:nth-child(2) .photo {
			min-height: 200px;
		}
	}

	h3,
	.editorial :global(h3),
	dt {
		font-size: 16px;
		font-weight: normal;
		line-height: 30px;
		letter-spacing: 1.78px;
		text-transform: uppercase;
		color: var(--color-sky-on-light);
	}

	.editorial :global(h2) {
		font-size: 36px;
		line-height: 40px;
		color: #153558;
		margin-bottom: 0;
	}
</style>
