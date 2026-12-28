<script lang="ts">
	import { snapshot } from '$app/navigation';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { MemberProfileData } from '#lib/server/pages/profile.ts';

	let { profile }: { profile: MemberProfileData } = $props();
	let about: HTMLInputElement;
	let archive: HTMLInputElement;

	snapshot({
		capture: () => archive.checked,
		restore: (archived) => {
			(archived ? archive : about).checked = true;
		}
	});
</script>

<article class="editorial isolate [&_a]:outline-none">
	<header class="detail-header">
		<div class="order-2 w-full flex-auto lg:order-none lg:w-[33%]">
			<h1 class="text-[4rem] leading-none">{profile.name}</h1>
			<h2>{profile.jobTitle}</h2>
			{#if profile.website}
				<Button href={profile.website.href} target="_blank" rel="noopener">Visit Site</Button>{' '}
			{/if}
			{#if profile.availableForWork}
				<Button href="#" variant="outline">Hire Me</Button>
			{/if}
		</div>
		<div class="w-full flex-auto min-[500px]:w-3/4 lg:w-2/5">
			<figure class="relative max-w-[800px]">
				<img
					class="inline size-full rounded-4xl align-baseline"
					src={profile.image}
					alt={profile.name}
				/>
				<figcaption class="absolute right-0 bottom-[30px]">
					{#each profile.tags as tag}
						<div
							class="mb-2 bg-[#6f9dca] pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)]"
						>
							{tag}
						</div>
					{/each}
				</figcaption>
			</figure>
		</div>
	</header>

	<section class="detail-tabs mx-detail flex flex-wrap justify-center lg:justify-start">
		<input name="tabs" type="radio" id="tab-1" bind:this={about} checked />
		<label for="tab-1">About</label>
		<div class="panel flex-col lg:flex-row">
			<div
				class="flex w-full flex-wrap md:flex-nowrap lg:order-2 lg:w-[33%] lg:flex-col lg:flex-wrap"
			>
				<div class="h-40 w-full rounded-4xl bg-divider p-8 md:order-2 lg:order-none">
					<div class="my-2">
						<i
							class="mr-2 inline-block align-middle font-icon text-[1.8rem]/[1.4] font-black text-navy not-italic"
							aria-hidden="true"
						>
							&#xf3c5;
						</i>
						{profile.location}
					</div>
					{#if profile.memberSince}
						<div class="my-2">
							<i
								class="mr-2 inline-block align-middle font-icon text-[1.8rem]/[1.4] font-black text-navy not-italic"
								aria-hidden="true"
							>
								&#xf073;
							</i>
							Member since {profile.memberSince}
						</div>
					{/if}
				</div>
				<div class="w-full">
					<h3>Social</h3>
					<ul>
						{#if profile.website}
							<li class="my-2">
								<a href={profile.website.href} target="_blank" rel="noopener">
									<i
										class="mr-2 inline-block align-middle font-icon text-[1.8rem]/[1.4] font-black text-sky-blue not-italic"
										aria-hidden="true"
									>
										&#xf0ac;
									</i>
									{profile.website.label}
								</a>
							</li>
						{/if}
						{#each profile.socials as social}
							<li class="my-2">
								<a href={social.href} target="_blank" rel="noopener">
									<i
										class="mr-2 inline-block align-middle font-brand text-[1.8rem]/[1.4] font-normal text-sky-blue not-italic"
										aria-hidden="true"
									>
										{social.icon}
									</i>
									{social.label}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</div>
			<div class="flex w-full flex-wrap lg:w-[66%] lg:flex-col lg:pr-8">
				<div class="w-full">
					<h3>Biography</h3>
					{@html profile.biography}
				</div>
				{#if profile.skills.length}
					<div class="w-full">
						<h3>Skills</h3>
						{#each profile.skills as skill}
							<Badge href={skill.href}>{skill.label}</Badge>{' '}
						{/each}
					</div>
				{/if}
			</div>
		</div>

		<input name="tabs" type="radio" id="tab-2" bind:this={archive} />
		<label for="tab-2">Archive <span>0</span></label>
		<div class="panel flex-col">
			<h3>Archive</h3>
			<p>Member video archive feature is coming soon</p>
		</div>
	</section>
</article>

<style>
	section :global(a:not([data-slot='badge'])) {
		color: var(--color-navy);
		font-weight: 500;
		&:visited {
			color: inherit;
		}
		&:hover {
			color: var(--color-sky-blue);
		}
	}
</style>
