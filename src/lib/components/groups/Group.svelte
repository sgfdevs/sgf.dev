<script lang="ts">
	import MemberCard from '#lib/components/members/MemberCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { markdownLinks } from '#lib/markdown-links.ts';
	import type { GroupData } from '#lib/server/pages/groups.ts';

	let { name, group }: { name: string; group: GroupData } = $props();
</script>

<div>
	<header class="detail-header detail-art">
		<div class="w-full">
			<p class="my-[1em] text-sky-on-light uppercase">Group</p>
			<h1 class="mx-auto my-8 pr-4 text-[2.5rem] leading-none min-[500px]:text-[4rem]">{name}</h1>
			{#if group.website}
				<Button href={group.website} data-sveltekit-reload>Visit Site</Button>
			{/if}
		</div>
		<div class="detail-media">
			<iframe
				title={name}
				class="h-[440px] w-full rounded-4xl align-baseline"
				src="https://www.youtube.com/embed/3a5mR5xoUbc"
				allow="
					accelerometer;
					autoplay;
					clipboard-write;
					encrypted-media;
					gyroscope;
					picture-in-picture;
				"
				allowfullscreen
			></iframe>
		</div>
	</header>

	<section class="detail-tabs mx-detail flex flex-wrap justify-center lg:justify-start">
		<label for="tab-1" class="group">
			<input name="tabs" type="radio" id="tab-1" checked />
			<span class="link-sweep">About</span>
		</label>
		<div class="panel flex-col lg:flex-row">
			<div class="flex w-full flex-wrap lg:order-2 lg:w-[33%] lg:flex-col">
				<div class="h-40 w-full rounded-4xl bg-divider p-8 md:max-lg:order-2">
					{#if group.location?.trim()}
						<div class="my-2">
							<i
								aria-hidden="true"
								class="mr-2 inline-block align-middle font-icon text-[1.8rem]/[1.4] font-black text-navy not-italic"
							>
								&#xf3c5;
							</i>
							{group.location}
						</div>
					{/if}
					{#if group.established?.trim()}
						<div class="my-2">
							<i
								aria-hidden="true"
								class="mr-2 inline-block align-middle font-icon text-[1.8rem]/[1.4] font-black text-navy not-italic"
							>
								&#xf073;
							</i>
							{group.established}
						</div>
					{/if}
				</div>
				{#if group.image}
					<div class="mx-auto my-4 w-1/2 lg:w-full">
						<img class="inline rounded-4xl align-baseline" src={group.image} alt={name} />
					</div>
				{/if}
				<div class="w-full">
					<h3 class="my-[1em] text-[1.17em]">Social</h3>
					<ul class="flex w-full flex-wrap justify-between wrap-anywhere">
						{#each group.socials as social}
							<li class="my-2 w-full min-[375px]:w-2/5">
								<a href={social.href} class="social-link" data-sveltekit-reload>
									<i
										class={[
											'mr-2 inline-block align-middle text-[1.8rem]/[1.4] not-italic text-sky-on-light',
											social.brand ? 'font-brand font-normal' : 'font-icon font-black'
										]}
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
				<div class="bio editorial w-full" {@attach markdownLinks(group.about)}>
					<h3 class="my-[1em] text-[1.17em]">Biography</h3>
					{@html group.about}
				</div>
				{#if group.skills.length}
					<div class="w-full">
						<h3 class="my-[1em] text-[1.17em]">Skills</h3>
						{#each group.skills as skill}
							<Badge href={skill.href}>{skill.name}</Badge>{' '}
						{/each}
					</div>
				{/if}
			</div>
		</div>

		{#if group.presentations.length}
			<label for="tab-2" class="group">
				<input name="tabs" type="radio" id="tab-2" />
				<span class="link-sweep">
					Upcoming Events<span class="tab-count">{' '}{group.presentations.length}</span>
				</span>
			</label>
			<div class="panel flex-col">
				<h3 class="my-[1em] text-[1.17em]">Events</h3>
				<div class="card-grid">
					{#each group.presentations as talk}
						{#if talk.primary}
							<Card.Root>
								<Card.Image
									square
									src={talk.primary.image}
									alt={talk.primary.name}
									tags={talk.primary.tags}
								/>
								<Card.Content>
									<Card.Header>
										<Card.Title>{talk.title}</Card.Title>
										{#each talk.names as presenter}
											<Card.Description>{presenter}</Card.Description>
										{/each}
										<Card.Description>{talk.event}</Card.Description>
									</Card.Header>
									<Card.Footer>
										<Button href="#" variant="outline" size="sm">Details</Button>
									</Card.Footer>
								</Card.Content>
							</Card.Root>
						{/if}
					{/each}
				</div>
			</div>
		{/if}

		{#if group.leaders.length}
			<label for="tab-3" class="group">
				<input name="tabs" type="radio" id="tab-3" />
				<span class="link-sweep">
					Leaders<span class="tab-count">{' '}{group.leaders.length}</span>
				</span>
			</label>
			<div class="panel flex-col">
				<h3 class="my-[1em] text-[1.17em]">Leaders</h3>
				<div class="card-grid">
					{#each group.leaders as leader}
						<MemberCard member={leader} />
					{/each}
				</div>
			</div>
		{/if}
	</section>
</div>

<style>
	.bio :global(a),
	li a {
		color: var(--color-navy);
		font-weight: 500;
		&:visited {
			color: inherit;
		}
		&:hover {
			color: var(--color-sky-on-light);
		}
	}
</style>
