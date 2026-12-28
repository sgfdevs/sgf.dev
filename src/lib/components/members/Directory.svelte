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
	<header class="mb-[14px] flex flex-col justify-between gap-y-[14px] text-white sm:flex-row">
		<section>
			<img class="inline align-baseline" src="/images/headlines/directory.svg" alt="Directory" />
			<span class="max-sm:block">Find the Best Agencies and Professionals</span>
		</section>
		<section
			class="flex shrink-0 flex-wrap items-center justify-between gap-y-2 whitespace-nowrap sm:items-end"
		>
			<span class="mr-[14px] font-light sm:-translate-y-[5px]">
				<strong class="font-bold">{directory.total}</strong> Members
			</span>
			{#if directory.registerUrl}
				<Button href={directory.registerUrl} variant="outline-light">Join Us</Button>
			{/if}
		</section>
	</header>
	<nav class="rounded-card bg-[#f4f4f4]" aria-label="Directory skills" data-sveltekit-reset="false">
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
						class="flex size-[18px] translate-x-[6px] -translate-y-0.5 items-center justify-center rounded-full bg-sky-blue text-[12px] font-bold text-white"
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
					<a
						href={filter.href}
						aria-label={filter.active ? `Remove ${filter.name}` : undefined}
						class={[
							'action-pill flex min-h-[30px] items-center rounded-button border px-5 text-[14px] font-semibold max-sm:leading-5 max-sm:wrap-anywhere sm:h-[30px]',
							filter.active
								? [
										'border-link-blue bg-link-blue text-white',
										'hover:bg-white hover:text-link-blue active:bg-white active:text-link-blue',
										'focus-visible:bg-white focus-visible:text-link-blue focus-visible:outline-offset-3 focus-visible:outline-link-blue focus-visible:transition-none'
									]
								: 'border-[#d8d8d8] text-black hover:border-link-blue hover:bg-link-blue hover:text-white'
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
		<div class="mb-[50px] card-grid">
			{#each directory.members as member}
				<MemberCard {member} />
			{/each}
		</div>
	{/if}
</div>
