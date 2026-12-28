<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import type { JobsData } from '#lib/server/pages/jobs.ts';

	let {
		jobs,
		sponsorshipUrl
	}: {
		jobs: JobsData;
		sponsorshipUrl: string | null;
	} = $props();
</script>

<div
	class="rounded-card bg-navy px-[calc(var(--spacing-site-edge)+46px)] py-[30px] max-[400px]:px-6"
>
	<header
		class="buttons-on-navy mb-[14px] flex flex-col justify-between gap-y-[14px] text-white sm:flex-row"
	>
		<section>
			<img class="inline align-baseline" src="/images/headlines/jobs.svg" alt="Jobs" />
			<span class="max-sm:block sm:relative sm:-top-0.5 sm:left-[5px]">
				Filter features coming soon!
			</span>
		</section>
		<section
			class="flex shrink-0 flex-wrap items-center justify-between gap-y-2 whitespace-nowrap sm:items-end"
		>
			<span class="mr-[14px] font-light sm:-translate-y-[5px]">
				<strong class="font-bold">{jobs.length}</strong> Jobs
			</span>
			{#if sponsorshipUrl}
				<Button href={sponsorshipUrl} variant="outline">Post a Job</Button>
			{/if}
		</section>
	</header>
	<nav class="rounded-card bg-[#f4f4f4]">
		<ul class="flex text-[14px] font-semibold tracking-[0.5px] text-navy uppercase">
			<li class="flex items-center border-r border-divider py-5 pr-[22px] pl-8">
				<span class="font-icon leading-none font-light" aria-hidden="true">&#xf0b0;</span>
			</li>
			<li
				class="flex cursor-pointer items-center border-r border-divider bg-divider px-[25px] py-5"
			>
				Skills
				<span class="ml-[14px] translate-y-0.5 font-icon" aria-hidden="true">&#xf078;</span>
			</li>
		</ul>
	</nav>
</div>

<div class="site-container my-[75px]">
	<Table.Root containerLabel="Jobs">
		<Table.Header>
			<Table.Row>
				<Table.Head scope="col">Position</Table.Head>
				<Table.Head scope="col">Company</Table.Head>
				<Table.Head scope="col">Location</Table.Head>
				<Table.Head scope="col">Employment Type</Table.Head>
				<Table.Head scope="col">Posted</Table.Head>
				<Table.Head scope="col">Compensation</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each jobs as job}
				<Table.Row
					class="relative cursor-pointer hover:bg-black/[0.075] motion-safe:[transition:background-color_175ms_ease-out]"
				>
					<Table.Head scope="row">
						<a href={job.href} class="link-sweep after:absolute after:inset-0">
							{job.name}
						</a>
					</Table.Head>
					<Table.Cell>{job.company}</Table.Cell>
					<Table.Cell>{job.location}</Table.Cell>
					<Table.Cell>{job.employmentType}</Table.Cell>
					<Table.Cell>{job.posted}</Table.Cell>
					<Table.Cell>{job.compensation}</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
