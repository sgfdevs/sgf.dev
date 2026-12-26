<script lang="ts">
	import { navigating, page } from '$app/state';
	import type { loadDirectory } from '#lib/server/pages/directory.ts';
	import { directoryFilters } from '#lib/directory-filters.ts';
	import MemberCard from './MemberCard.svelte';

	let { directory }: { directory: Awaited<ReturnType<typeof loadDirectory>> } = $props();

	const pending = $derived(navigating.to?.url);
	const { skills, filters } = $derived(
		directoryFilters(
			directory.filters,
			pending?.pathname === page.url.pathname ? pending : page.url
		)
	);
</script>

<div class="rounded-[27px] bg-navy px-[46px] py-[30px]">
	<header class="mb-[14px] flex justify-between text-white">
		<section>
			<img class="inline align-baseline" src="/images/headlines/directory.svg" alt="Directory" />
			<span>Find the Best Agencies and Professionals</span>
		</section>
		<section class="flex items-end">
			<span class="mr-[14px] -translate-y-[5px] font-light">
				<strong class="font-bold">{directory.total}</strong> Members
			</span>
			{#if directory.registerUrl}
				<a
					href={directory.registerUrl}
					class="inline-flex h-10 items-center rounded-[25.5px] border border-sky-blue px-6 text-[14px] font-semibold focus-visible:outline-none"
				>
					Join Us
				</a>
			{/if}
		</section>
	</header>
	<nav
		class="rounded-[27px] bg-[#f4f4f4]"
		aria-label="Directory skills"
		data-sveltekit-reset="false"
	>
		<ul class="flex text-[14px] font-semibold tracking-[0.5px] text-navy uppercase">
			<li class="flex items-center border-r border-[#e6e6e6] py-5 pr-[22px] pl-8">
				<span class="font-icon leading-none font-light" aria-hidden="true">&#xf0b0;</span>
			</li>
			<li
				class="flex cursor-pointer items-center border-r border-[#e6e6e6] bg-[#e6e6e6] px-[25px] py-5"
			>
				Skills
				{#if skills.length}
					<span
						class="flex size-[18px] translate-x-[6px] -translate-y-0.5 items-center justify-center rounded-full bg-sky-blue text-[12px] font-bold text-white"
					>
						{skills.length}
					</span>
				{/if}
				<span class="ml-[14px] translate-y-0.5 font-icon" aria-hidden="true">&#xf078;</span>
			</li>
		</ul>
		<ul class="flex flex-wrap border-t border-[#e6e6e6] px-6 pt-6 pb-[14px]">
			{#each filters as filter}
				<li class="mr-2.5 mb-2.5 flex">
					<a
						href={filter.href}
						aria-label={filter.active ? `Remove ${filter.name}` : undefined}
						class={[
							'flex h-[30px] items-center rounded-[25.5px] border border-[#d8d8d8] px-5 text-[14px] font-semibold transition-all duration-250 hover:border-sky-blue',
							filter.active ? 'bg-sky-blue text-white' : 'text-black hover:text-sky-blue'
						]}
					>
						{filter.name}
						{#if filter.active}
							<span class="translate-x-[9px] font-icon" aria-hidden="true">&#xf00d;</span>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</div>

<div class="site-container mt-[50px]">
	{#if directory.members.length}
		<div
			class="mb-[50px] grid grid-cols-[repeat(auto-fill,minmax(315px,1fr))] gap-x-[27px] gap-y-[25px]"
		>
			{#each directory.members as member}
				<MemberCard {member} />
			{/each}
		</div>
	{/if}
</div>
