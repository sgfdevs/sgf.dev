<script lang="ts">
	import type { loadJob } from '#lib/server/pages/details.ts';

	let { job }: { job: Awaited<ReturnType<typeof loadJob>> } = $props();
</script>

{#if job.company}
	<h1>{job.company}</h1>
{/if}
<h2>{job.name}</h2>
<div>{job.location ?? ''} | {job.employmentType ?? ''} | {job.compensation ?? ''}</div>
<div class="[&_ul]:list-disc [&_ul_li]:ml-[1em]">
	{@html job.description}
</div>
<div>
	<a
		href={job.applyUrl}
		target="_blank"
		rel="noopener"
		class="inline-flex h-10 items-center rounded-full bg-sky-blue px-6 text-[14px] font-semibold text-white"
	>
		Apply Now
	</a>
</div>
{#if job.skills}
	<div class="my-[50px]">
		<h3>Skills</h3>
		<div>
			{#each job.skills as skill}
				<span
					class="inline-flex h-10 items-center rounded-full border border-sky-blue px-6 text-[14px] font-semibold text-navy"
				>
					{skill.name}
				</span>{' '}
			{/each}
		</div>
	</div>
{:else}
	<div class="mb-[50px]"></div>
{/if}
