<script lang="ts">
	import type { DevNightData } from '#lib/server/pages/dev-night.ts';

	let { event }: { event: DevNightData } = $props();
	let hoveredPresenter = $state.raw<DevNightData['talks'][number]['people'][number]>();
</script>

<section
	class="relative z-10 overflow-hidden rounded-card bg-navy pb-36 text-center text-white [&_a:focus-visible]:outline-white"
>
	<time class="block text-[20px] font-bold" datetime={event.datetime}>
		<span class="inline-block w-[270px] border-x-2 border-sky-blue py-[14px]">{event.date}</span>
	</time>
	<div
		class="headline relative mb-[60px] inline-block -translate-y-1 px-[50px] pt-[30px] pb-[22px]"
	>
		<img class="inline align-baseline" src="/images/headlines/dev_night.svg" alt="Dev Night" />
	</div>
	<ul
		data-count={event.talks.length}
		class={[
			'grid grid-cols-[repeat(3,1fr)] gap-[50px] px-[calc(var(--spacing-site-edge)+43px)]',
			'data-[count=1]:grid-cols-[1fr] data-[count=2]:grid-cols-[repeat(2,1fr)]',
			'[@media(max-width:768px)]:block'
		]}
	>
		{#each event.talks as talk}
			<li
				class={[
					'relative flex flex-col items-center border-2 border-sky-blue bg-navy p-[33px]',
					'only:mx-auto only:max-w-[575px] [@media(max-width:768px)]:not-first:mt-[24px]'
				]}
			>
				<div
					class={[
						'absolute -top-10 flex',
						'*:block *:size-[80px] *:overflow-hidden *:rounded-[50%] *:border-2 *:border-sky-blue *:bg-navy',
						'*:not-first:-ml-[10px] *:not-first:-rotate-y-1'
					]}
				>
					{#each talk.people as person}
						{#if person.href}
							<a
								class="shrink-0 text-sky-blue"
								href={person.href}
								onmouseenter={() => (hoveredPresenter = person)}
								onmouseleave={() => (hoveredPresenter = undefined)}
							>
								<img
									class={[
										'inline size-full rounded-[50%] object-cover align-baseline grayscale',
										!person.name.trim() &&
											'hover:brightness-110 motion-safe:[transition:filter_175ms_ease-out]'
									]}
									src={person.image}
									alt={person.name}
								/>
							</a>
						{:else}
							<img
								class="object-cover align-baseline grayscale"
								src={person.image}
								alt={person.name}
							/>
						{/if}
					{/each}
				</div>
				{#if talk.meetup}
					<a
						class={[
							'my-[1em] text-[24px]/[28px] underline decoration-2 underline-offset-2',
							'hover:text-sky-100 focus-visible:text-sky-100',
							'forced-colors:hover:decoration-double forced-colors:focus-visible:decoration-double',
							'motion-safe:transition-[color] motion-safe:duration-175 motion-safe:ease-[ease-out]'
						]}
						href={talk.meetup}
						target="_blank"
						rel="noopener"
						title="Meetup Link"
					>
						<h3 class="-my-[1em] py-[1em]">
							<span class="link-sweep">{talk.title}</span>
						</h3>
					</a>
				{:else}
					<h3 class="my-[1em] text-[24px]/[28px]">{talk.title}</h3>
				{/if}
				<dl>
					<dt class="inline-block tracking-[0.7px] uppercase">Presented By</dt>
					{#each talk.people as person}
						{' '}
						<dd
							class="inline-block tracking-[0.7px] uppercase not-first-of-type:before:content-['_|_']"
						>
							{#if person.href}
								<a
									class={[
										'link-sweep text-sky-blue focus-visible:outline-offset-1',
										hoveredPresenter === person && 'linked-hover'
									]}
									href={person.href}
								>
									{person.name}
								</a>
							{:else}
								{person.name}
							{/if}
						</dd>
					{/each}
				</dl>
				{#if talk.group}
					<dl>
						<dt class="inline-block tracking-[0.7px] uppercase">From</dt>
						<dd class="inline-block tracking-[0.7px] uppercase">
							<a
								class="link-sweep text-sky-blue focus-visible:outline-offset-1"
								href={talk.group.href}
							>
								{talk.group.name}
							</a>
						</dd>
					</dl>
				{/if}
			</li>
		{/each}
	</ul>
</section>

<style>
	section {
		--line: url('/images/circuit_line.svg');
	}
	h3 .link-sweep {
		background-position: left bottom 0.17em;
	}
	dd .link-sweep {
		transition-property: background-size, color;

		&:is(:hover, :focus-visible, .linked-hover) {
			color: color-mix(in srgb, var(--color-sky-blue) 75%, white);
		}
	}
	.headline {
		--oval: url('/images/circuit_oval.svg');
		background:
			var(--oval) 0 0 / 11px 11px no-repeat,
			var(--oval) right 0 / 11px 11px no-repeat,
			var(--oval) 0 bottom / 11px 11px no-repeat,
			var(--oval) right bottom / 11px 11px no-repeat,
			var(--line) right 0 top 4px / 2px repeat-x,
			var(--line) right 0 bottom 4px / 2px repeat-x;
	}
	ul {
		background: var(--line) center / 2px repeat-x;
	}
	li::after {
		position: absolute;
		pointer-events: none;
		inset: auto 0 100%;
		margin: auto;
		width: 100%;
		height: 71px;
		background-image: var(--line), var(--line);
		background-size: 2px;
		background-repeat: repeat-y;
	}
	@media (width > 768px) {
		[data-count='2'] li:first-child::after {
			content: '';
			background-position:
				right 73px top 0,
				right 48px top 0;
		}
		[data-count='2'] li:last-child::after {
			content: '';
			background-position: 48px, 73px;
		}
		[data-count='3'] li:nth-child(2)::after {
			content: '';
			max-width: 500px;
			background-image: var(--line), var(--line), var(--line), var(--line);
			background-position:
				48px,
				73px,
				right 73px top 0,
				right 48px top 0;
		}
	}
	@media (width <= 768px) {
		ul {
			background-position: 0 50px;
		}
		li::after {
			content: '';
			max-width: 500px;
			background-position:
				48px,
				right 73px top 0;
		}
		li + li::after {
			height: 24px;
		}
	}
</style>
