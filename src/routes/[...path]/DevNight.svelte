<script lang="ts">
	import type { PageData } from './$types';

	let { event }: { event: NonNullable<PageData['devNight']> } = $props();
</script>

<section
	class="relative z-10 overflow-hidden rounded-[27px] bg-navy pb-36 text-center text-white [&_a:focus-visible]:outline-none"
>
	<time class="block text-[20px] font-bold" datetime={event.datetime}>
		<span class="inline-block w-[270px] border-x-2 border-sky-blue py-[14px]">{event.date}</span>
	</time>
	<div
		class="headline relative mb-[60px] inline-block -translate-y-1 px-[50px] pt-[30px] pb-[22px]"
	>
		<img class="inline align-baseline" src="/images/headlines/dev_night.svg" alt="Dev Night" />
	</div>
	<ul data-count={event.talks.length} class="gap-[50px] px-[43px]">
		{#each event.talks as talk}
			<li class="relative flex flex-col items-center border-2 border-sky-blue bg-navy p-[33px]">
				<div class="members absolute -top-10 flex">
					{#each talk.people as { name, image: src = '/images/pipey.jpg', href }}
						{#if href}
							<a class="shrink-0 text-sky-blue" {href} data-sveltekit-preload-data="off">
								<img {src} alt={name} />
							</a>
						{:else}
							<img {src} alt={name} />
						{/if}
					{/each}
				</div>
				{#if talk.meetup}
					<a
						class="underline"
						href={talk.meetup}
						target="_blank"
						rel="noopener"
						title="Meetup Link"
					>
						<h3>{talk.title}</h3>
					</a>
				{:else}
					<h3>{talk.title}</h3>
				{/if}
				<dl>
					<dt>Presented By</dt>
					{#each talk.people as person}
						{' '}
						<dd>
							{#if person.href}
								<a href={person.href} data-sveltekit-preload-data="off">{person.name}</a>
							{:else}
								{person.name}
							{/if}
						</dd>
					{/each}
				</dl>
				{#if talk.group}
					<dl>
						<dt>From</dt>
						<dd><a href={talk.group.href}>{talk.group.name}</a></dd>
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
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		background: var(--line) center / 2px repeat-x;
	}
	[data-count='1'] {
		grid-template-columns: 1fr;
	}
	[data-count='1'] li {
		max-width: 575px;
		margin-inline: auto;
	}
	[data-count='2'] {
		grid-template-columns: repeat(2, 1fr);
	}
	li::after {
		position: absolute;
		inset: auto 0 100%;
		margin: auto;
		width: 100%;
		height: 52px;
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
			display: block;
			background-position: 0 50px;
		}
		li + li {
			margin-top: 24px;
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
	.members > * {
		display: block;
		width: 80px;
		height: 80px;
		border: 2px solid var(--color-sky-blue);
		border-radius: 50%;
		background: var(--color-navy);
		overflow: hidden;
	}
	.members > :not(:first-child) {
		margin-left: -10px;
		transform: rotateY(-1deg);
	}
	li img {
		display: inline;
		vertical-align: baseline;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		object-fit: cover;
		filter: grayscale(100%);
	}
	h3 {
		margin-block: 1em;
		font-size: 24px;
		line-height: 28px;
	}
	dt,
	dd {
		display: inline-block;
		text-transform: uppercase;
		letter-spacing: 0.7px;
	}
	dd + dd::before {
		content: ' | ';
	}
	dl a {
		color: var(--color-sky-blue);
	}
</style>
