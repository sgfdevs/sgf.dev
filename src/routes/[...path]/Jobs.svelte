<script lang="ts">
	import type { PageData } from './$types';

	let {
		jobs,
		sponsorshipUrl
	}: {
		jobs: NonNullable<PageData['jobs']>;
		sponsorshipUrl: PageData['sponsorshipUrl'];
	} = $props();
</script>

<div class="rounded-[27px] bg-navy px-[46px] py-[30px]">
	<header class="mb-[14px] flex justify-between text-white">
		<section>
			<img class="inline align-baseline" src="/images/headlines/jobs.svg" alt="Jobs" />
			<span class="relative -top-0.5 left-[5px]">Filter features coming soon!</span>
		</section>
		<section class="flex items-end">
			<span class="mr-[14px] -translate-y-[5px] font-light">
				<strong class="font-bold">{jobs.length}</strong> Jobs
			</span>
			{#if sponsorshipUrl}
				<a
					href={sponsorshipUrl}
					class="inline-flex h-10 items-center rounded-[25.5px] border border-sky-blue px-6 text-[14px] font-semibold focus-visible:outline-none"
				>
					Post a Job
				</a>
			{/if}
		</section>
	</header>
	<nav class="rounded-[27px] bg-[#f4f4f4]">
		<ul class="flex text-[14px] font-semibold tracking-[0.5px] text-navy uppercase">
			<li class="flex items-center border-r border-[#e6e6e6] py-5 pr-[22px] pl-8">
				<span class="font-icon leading-none font-light" aria-hidden="true">&#xf0b0;</span>
			</li>
			<li
				class="flex cursor-pointer items-center border-r border-[#e6e6e6] bg-[#e6e6e6] px-[25px] py-5"
			>
				Skills
				<span class="ml-[14px] translate-y-0.5 font-icon" aria-hidden="true">&#xf078;</span>
			</li>
		</ul>
	</nav>
</div>

<div class="my-[75px] px-[30px] lg:px-[50px]">
	<table class="w-full text-left text-[#212529]" data-sveltekit-preload-data="off">
		<thead>
			<tr>
				<th scope="col">Position</th>
				<th scope="col">Company</th>
				<th scope="col">Location</th>
				<th scope="col">Employment Type</th>
				<th scope="col">Posted</th>
				<th scope="col">Compensation</th>
			</tr>
		</thead>
		<tbody>
			{#each jobs as job}
				<tr class="relative cursor-pointer hover:bg-black/[0.075]">
					<th scope="row">
						<a href={job.href} class="after:absolute after:inset-0">{job.name}</a>
					</th>
					<td>{job.company}</td>
					<td>{job.location}</td>
					<td>{job.employmentType}</td>
					<td>{job.posted}</td>
					<td>{job.compensation}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	th,
	td {
		padding: 0.75rem;
		vertical-align: top;
		border-top: 1px solid #dee2e6;
	}

	thead th {
		vertical-align: bottom;
		border-bottom: 2px solid #dee2e6;
	}
</style>
