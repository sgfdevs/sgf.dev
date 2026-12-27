<script lang="ts">
	import type { GroupData } from '#lib/server/pages/groups.ts';

	let { name, group }: { name: string; group: GroupData } = $props();
</script>

<div class="mx-[5vmax] [&_a:focus-visible]:outline-none">
	<header
		class="flex flex-col flex-wrap items-center bg-[url('/images/circuitry/circuit_graphic.svg')] bg-[position:0%_-30%] bg-no-repeat py-8 text-center text-black lg:flex-row lg:flex-nowrap lg:bg-[position:60%_-35%] lg:pt-16 lg:text-left"
	>
		<div class="order-2 w-full flex-auto lg:order-none lg:w-[33%]">
			<p class="my-[1em] text-sky-blue uppercase">Group</p>
			<h1 class="mx-auto my-8 pr-4 text-[4rem] leading-none">{name}</h1>
			{#if group.website}
				<a
					class="inline-flex h-[40px] items-center rounded-button bg-sky-blue px-[24px] text-[14px] font-semibold text-white"
					href={group.website}
					data-sveltekit-reload
				>
					Visit Site
				</a>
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
							<a
								href={skill.href}
								class="inline-flex h-[40px] items-center rounded-button border border-divider px-[24px] text-[14px] font-semibold text-black"
							>
								{skill.name}
							</a>{' '}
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
				<div class="grid grid-cols-[repeat(auto-fill,minmax(315px,1fr))] gap-x-[27px] gap-y-[25px]">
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
				<div class="grid grid-cols-[repeat(auto-fill,minmax(315px,1fr))] gap-x-[27px] gap-y-[25px]">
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
	<div class="max-w-full rounded-card border border-[#f5f7f7]">
		<figure class="relative h-[228px] overflow-hidden rounded-t-card">
			<img
				class="inline size-full object-cover align-baseline"
				src={person.image ?? '/images/pipey.jpg'}
				alt={person.name}
			/>
			<figcaption class="absolute right-0 bottom-4">
				{#each person.tags as tag}
					<div
						class="mb-2 bg-[#6f9dca] pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)]"
					>
						{tag}
					</div>
				{/each}
			</figcaption>
		</figure>
		<div class="rounded-b-card bg-white px-4 pt-[14px] pb-[13px]">
			<dl class="text-center text-navy">
				<dt class="leading-normal font-semibold">{title}</dt>
				{#each lines as line}
					<dd class="text-[15px] leading-normal">{line}</dd>
				{/each}
			</dl>
			<footer class="mt-5 flex">
				<!-- svelte-ignore a11y_invalid_attribute (Razor links to the top of this page.) -->
				<a
					class="inline-flex h-[30px] items-center rounded-button border border-sky-blue px-[14px] text-[14px] font-semibold text-navy"
					href="#"
				>
					{action}
				</a>
			</footer>
		</div>
	</div>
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
