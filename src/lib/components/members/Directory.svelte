<script lang="ts">
	import { navigating, page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { DirectoryData } from '#lib/server/pages/directory.ts';
	import { directoryFilters } from '#lib/directory-filters.ts';
	import MemberCard from './MemberCard.svelte';

	let { directory }: { directory: DirectoryData } = $props();

	const pending = $derived(navigating.to?.url);
	const { skills, filters } = $derived(
		directoryFilters(
			directory.filters,
			pending?.pathname === page.url.pathname ? pending : page.url
		)
	);
</script>

<div
	class="rounded-card bg-navy px-[calc(var(--spacing-site-edge)+46px)] py-[30px] max-[400px]:px-6"
>
	<header
		class="buttons-on-navy mb-[14px] flex flex-col justify-between gap-y-[14px] text-white sm:flex-row"
	>
		<section>
			<img
				class="inline align-baseline"
				src="/images/headlines/directory.svg#on-navy"
				alt="Directory"
			/>
			<span class="max-sm:block">Find the Best Agencies and Professionals</span>
		</section>
		<section
			class="flex shrink-0 flex-wrap items-center justify-between gap-y-2 whitespace-nowrap sm:items-end"
		>
			<span class="mr-[14px] font-light sm:-translate-y-[5px]">
				<strong class="font-bold">{directory.total}</strong> Members
			</span>
			{#if directory.registerUrl}
				<Button href={directory.registerUrl} variant="outline">Join Us</Button>
			{/if}
		</section>
	</header>
	<nav class="rounded-card bg-card" aria-label="Directory skills" data-sveltekit-reset="false">
		<ul class="flex text-[14px] font-semibold tracking-[0.5px] text-navy uppercase">
			<li class="flex items-center border-r border-divider py-5 pr-[22px] pl-8">
				<span class="font-icon leading-none font-light" aria-hidden="true">&#xf0b0;</span>
			</li>
			<li
				class="flex cursor-pointer items-center border-r border-divider bg-divider px-[25px] py-5"
			>
				Skills
				{#if skills.length}
					<span
						class="flex size-[18px] translate-x-[6px] -translate-y-0.5 items-center justify-center rounded-full bg-sky-on-light text-[12px] font-bold text-white"
					>
						{skills.length}
					</span>
				{/if}
				<span class="ml-[14px] translate-y-0.5 font-icon" aria-hidden="true">&#xf078;</span>
			</li>
		</ul>
		<ul class="flex flex-wrap border-t border-divider px-6 pt-6 pb-[14px]">
			{#each filters as filter}
				<li class="mr-2.5 mb-2.5 flex">
					<Button
						size="sm"
						variant={filter.active ? 'solid' : 'outline'}
						data-selected={filter.active || undefined}
						href={filter.href}
						aria-label={filter.active ? `Remove ${filter.name}` : undefined}
						class="min-h-[30px] px-5 max-sm:h-auto max-sm:leading-5 max-sm:wrap-anywhere"
					>
						{filter.name}
						{#if filter.active}
							<span class="translate-x-[9px] font-icon" aria-hidden="true">&#xf00d;</span>
						{/if}
					</Button>
				</li>
			{/each}
		</ul>
	</nav>
</div>

<div class="site-container mt-[50px]">
	{#if directory.members.length}
		<div class="mb-[50px] card-grid">
			{#each directory.members as member}
				<MemberCard {member} />
			{/each}
		</div>
	{/if}
</div>
