<script lang="ts">
	import type { PageData } from './$types';

	let { groups }: { groups: NonNullable<PageData['groups']> } = $props();
</script>

<div
	class="min-h-[440px] rounded-[27px] bg-navy bg-[url('/images/circuitry/header.svg')] bg-[position:112%] bg-no-repeat pt-[90px]"
>
	<h1 class="mx-auto max-w-[1200px] font-normal max-lg:px-[30px]">
		<img src="/images/headlines/groups.svg" class="inline align-baseline" alt="Groups" />
	</h1>
</div>

<div
	class="listing mx-auto -mt-[200px] mb-[50px] grid w-full max-w-[1230px] gap-[60px] md:px-[30px] [&_a:focus-visible]:outline-none"
>
	{#each groups as group}
		<section>
			{#if group.image}
				<div>
					<img class="inline rounded-[27px] align-baseline" src={group.image} alt={group.name} />
				</div>
			{/if}
			<div class="max-md:px-[30px]">
				<h2 class="mt-[0.83em] text-[36px] leading-10 text-[#153558]">{group.name}</h2>
				<h3 class="my-4">What we're about</h3>
				<div class="editorial">{@html group.about}</div>
				<a
					href={group.href}
					class="inline-flex h-10 items-center rounded-[25.5px] bg-sky-blue px-6 text-[14px] font-semibold text-white"
				>
					Group Details
				</a>
				{#if group.leaders}
					<dl class="mt-[14px] flex flex-wrap">
						<dt class="w-full shrink-0">Group Leaders</dt>
						{#each group.leaders as leader}
							<dd class="mr-4 last:mr-0">
								<!-- svelte-ignore a11y_invalid_attribute (Razor links to the top of this page.) -->
								<a class="text-sky-blue" href="#" data-sveltekit-preload-data="off">
									<img
										class="inline size-24 rounded-[27px] object-cover align-baseline grayscale"
										src={leader.image ?? '/images/pipey.jpg'}
										alt={leader.name}
									/>
									<span class="block text-[14px] leading-[21px] font-bold text-[#153558]">
										{leader.label}
									</span>
								</a>
							</dd>
						{/each}
					</dl>
				{/if}
			</div>
		</section>
	{/each}
</div>

<style>
	.listing {
		grid-template-columns: repeat(auto-fit, minmax(554px, 1fr));
		@media (width <= 768px) {
			grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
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
		color: var(--color-sky-blue);
	}

	section :global(p) {
		color: black;
		margin-block: 1em;
	}
	section :global(p a) {
		color: black;
		text-decoration: underline;
	}
	.editorial :global(h2) {
		font-size: 36px;
		line-height: 40px;
		color: #153558;
		margin-bottom: 0;
	}
</style>
