<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import type { LeadershipData } from '#lib/server/pages/leadership.ts';

	let { members }: { members: LeadershipData } = $props();
</script>

<header
	class="rounded-card bg-navy px-[30px] pt-[25px] pb-[247px] text-center text-white uppercase md:pt-[105px] lg:px-[50px]"
>
	<h1
		class="mx-auto max-w-[1284px] bg-navy bg-[url('/images/headlines/leadership_bg_3.svg')] bg-size-[100%_auto] bg-center bg-no-repeat text-[45px] leading-[137px] tracking-[4.5px] md:bg-[url('/images/headlines/leadership_bg.svg')] md:text-[60px] md:tracking-normal"
	>
		Leadership
	</h1>
</header>

<div class="mx-auto -mt-[187px] w-full max-w-[1500px] px-[30px] lg:px-[50px]">
	<ul
		class="mb-[105px] grid grid-cols-[repeat(auto-fill,minmax(min(305px,100%),1fr))] gap-[33px] wrap-anywhere"
	>
		{#each members.officers as officer}
			<li>
				<svelte:element this={officer.href ? 'a' : 'div'} class="block" href={officer.href}>
					<Card.Image
						square
						class="rounded-card grayscale"
						src={officer.image}
						alt={officer.href ? '' : officer.name}
					/>
					<h2 class="text-4xl leading-10 text-[#153558]">
						<span class={{ 'link-sweep': officer.href }}>{officer.name}</span>
					</h2>
				</svelte:element>
				<h3
					class="text-base leading-[30px] font-normal tracking-[1.78px] text-sky-on-light uppercase"
				>
					{officer.title}
				</h3>
				<div class="bio editorial underlined-links my-4 text-base text-black [&_p_a]:text-black">
					{@html officer.bio}
				</div>
			</li>
		{/each}
	</ul>

	<header class="mb-[42px] text-center">
		<h2 class="text-2xl leading-[43px] tracking-[2.4px] text-sky-on-light uppercase">
			Board Of Directors
		</h2>
	</header>
	{@render directors(members.board)}

	<header class="mb-9 flex text-left">
		<img class="mr-1.5" src="/images/headlines/history.svg" alt="History" />
	</header>
	{@render directors(members.history)}

	<div class="mb-[105px]">
		<p class="my-[1em]">
			Interested in joining the board? Apply using the the form below and a board member will
			contact you.
		</p>
		<p class="my-[1em]">
			<Button
				href="https://forms.gle/XaC7zjUP1ue2TVAV6"
				target="_blank"
				rel="noopener"
				class="text-sm/[inherit]"
			>
				Board Member Application
			</Button>
		</p>
	</div>
</div>

{#snippet directors(list: LeadershipData['board'] | LeadershipData['history'])}
	<ul
		class="mb-[105px] grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-[33px] wrap-anywhere"
	>
		{#each list as member}
			<li>
				<svelte:element
					this={member.href ? 'a' : 'div'}
					class="block text-sky-on-light"
					href={member.href}
				>
					<Card.Image square class="rounded-card grayscale" src={member.image} alt={member.name} />
					<h4 class="leading-10 text-[#153558]">
						<span class={{ 'link-sweep': member.href }}>{member.name}</span>
					</h4>
					{#if 'title' in member}
						<p class="text-base text-black"><strong>{member.title}</strong></p>
					{/if}
				</svelte:element>
			</li>
		{/each}
	</ul>
{/snippet}

<style>
	h2 .link-sweep {
		background-position: left bottom 0.25em;
		text-shadow:
			-2px 0 var(--color-white),
			2px 0 var(--color-white),
			0 2px var(--color-white);
	}

	.bio :global(h2) {
		margin: 0;
		font-size: 36px;
		line-height: 40px;
		color: #153558;
	}
	.bio :global(h3) {
		margin: 0;
		font-size: 16px;
		font-weight: normal;
		line-height: 30px;
		letter-spacing: 1.78px;
		text-transform: uppercase;
		color: var(--color-sky-on-light);
	}
	.bio :global(h4) {
		margin: 0;
		font-size: 18px;
		line-height: 40px;
		color: #153558;
	}
</style>
