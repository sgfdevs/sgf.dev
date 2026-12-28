<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import type { JobData } from '#lib/server/pages/details.ts';

	let { job }: { job: JobData } = $props();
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
	<a data-slot="button" href={job.applyUrl} target="_blank" rel="noopener" class={buttonVariants()}>
		<span>Apply Now</span>
	</a>
</div>
{#if job.skills}
	<div class="my-[50px]">
		<h3>Skills</h3>
		<div>
			{#each job.skills as skill}
				<Badge variant="outline">{skill.name}</Badge>{' '}
			{/each}
		</div>
	</div>
{:else}
	<div class="mb-[50px]"></div>
{/if}
