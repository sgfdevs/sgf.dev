<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import type { GroupData } from '#lib/server/pages/groups.ts';

	let { name, group }: { name: string; group: GroupData } = $props();
</script>

<div class="mx-[5vmax]">
	<header
		class="flex flex-col flex-wrap items-center bg-[url('/images/circuitry/circuit_graphic.svg')] bg-[position:0%_-30%] bg-no-repeat py-8 text-center text-black lg:flex-row lg:flex-nowrap lg:bg-[position:60%_-35%] lg:pt-16 lg:text-left"
	>
		<div class="order-2 w-full flex-auto lg:order-none lg:w-[33%]">
			<p class="my-[1em] text-sky-blue uppercase">Group</p>
			<h1 class="mx-auto my-8 pr-4 text-[4rem] leading-none">{name}</h1>
			{#if group.website}
				<Button href={group.website} data-sveltekit-reload>Visit Site</Button>
			{/if}
		</div>
		<div
			class="w-3/4 flex-auto after:absolute after:top-[125px] after:right-0 after:-z-10 after:h-[200px] after:w-[300px] after:bg-navy min-[767px]:after:h-[340px] min-[767px]:after:w-[440px] lg:w-2/5 lg:after:w-[30%]"
		>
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

	<section class="detail-tabs flex flex-wrap justify-center lg:justify-start">
		<input name="tabs" type="radio" id="tab-1" checked />
		<label for="tab-1">About</label>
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
					<ul class="flex w-full flex-wrap justify-between">
						{#each group.socials as social}
							<li class="my-2 w-2/5">
								<a href={social.href} data-sveltekit-reload>
									<i
										class={[
											'mr-2 inline-block align-middle text-[1.8rem]/[1.4] not-italic text-sky-blue',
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
				<div class="bio editorial w-full">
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
			<input name="tabs" type="radio" id="tab-2" />
			<label for="tab-2">Upcoming Events <span>{group.presentations.length}</span></label>
			<div class="panel flex-col">
				<h3 class="my-[1em] text-[1.17em]">Events</h3>
				<div class="card-grid">
					{#each group.presentations as talk}
						{#if talk.primary}
							{@render card(talk.primary, talk.title, [...talk.names, talk.event], 'Details')}
						{/if}
					{/each}
				</div>
			</div>
		{/if}

		{#if group.leaders.length}
			<input name="tabs" type="radio" id="tab-3" />
			<label for="tab-3">Leaders <span>{group.leaders.length}</span></label>
			<div class="panel flex-col">
				<h3 class="my-[1em] text-[1.17em]">Leaders</h3>
				<div class="card-grid">
					{#each group.leaders as leader}
						{@render card(leader, leader.name, [leader.location], 'Profile')}
					{/each}
				</div>
			</div>
		{/if}
	</section>
</div>

{#snippet card(
	person: { name: string; image?: string; tags: string[] },
	title: string | null | undefined,
	lines: (string | null | undefined)[],
	action: string
)}
	<Card.Root>
		<Card.Image
			square
			src={person.image ?? '/images/pipey.jpg'}
			alt={person.name}
			tags={person.tags}
		/>
		<Card.Content>
			<Card.Header>
				<Card.Title>{title}</Card.Title>
				{#each lines as line}
					<Card.Description>{line}</Card.Description>
				{/each}
			</Card.Header>
			<Card.Footer>
				<Button href="#" variant="outline" size="sm">{action}</Button>
			</Card.Footer>
		</Card.Content>
	</Card.Root>
{/snippet}

<style>
	.bio :global(a),
	li a {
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
