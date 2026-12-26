<script lang="ts">
	import type { PageProps } from './$types';

	type Members = NonNullable<PageProps['data']['leadership']>;
	let { members }: { members: Members } = $props();
</script>

<header
	class="rounded-[27px] bg-navy px-[30px] pt-[25px] pb-[247px] text-center text-white uppercase md:pt-[105px] lg:px-[50px]"
>
	<h1
		class="mx-auto max-w-[1284px] bg-navy bg-[url('/images/headlines/leadership_bg_3.svg')] bg-size-[100%_auto] bg-center bg-no-repeat text-[45px] leading-[137px] tracking-[4.5px] md:bg-[url('/images/headlines/leadership_bg.svg')] md:text-[60px] md:tracking-normal"
	>
		Leadership
	</h1>
</header>

<div
	class="mx-auto -mt-[187px] w-full max-w-[1500px] px-[30px] lg:px-[50px] [&_a:focus-visible]:outline-none"
>
	<ul class="grid-cols-[repeat(auto-fit,minmax(305px,1fr))]">
		{#each members.officers as officer}
			<li>
				<figure>
					<img class="min-h-[305px]" src={officer.image} alt={officer.name} />
				</figure>
				<h2 class="text-4xl leading-10 text-[#153558]">
					<a href={officer.href} data-sveltekit-preload-data="off">{officer.name}</a>
				</h2>
				<h3 class="text-base leading-[30px] font-normal tracking-[1.78px] text-sky-blue uppercase">
					{officer.title}
				</h3>
				<div class="bio editorial my-4 text-base text-black [&_p_a]:text-black [&_p_a]:underline">
					{@html officer.bio}
				</div>
			</li>
		{/each}
	</ul>

	<header class="mb-[42px] text-center">
		<h2 class="text-2xl leading-[43px] tracking-[2.4px] text-sky-blue uppercase">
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
			<a
				href="https://forms.gle/XaC7zjUP1ue2TVAV6"
				class="inline-flex h-10 items-center rounded-[25.5px] bg-sky-blue px-6 text-sm leading-[inherit] font-semibold text-white"
				target="_blank"
				rel="noopener"
			>
				Board Member Application
			</a>
		</p>
	</div>
</div>

{#snippet directors(list: Members['board'] | Members['history'])}
	<ul class="grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
		{#each list as member}
			<li>
				<a class="text-sky-blue" href={member.href} data-sveltekit-preload-data="off">
					<figure>
						<img class="min-h-[200px]" src={member.image} alt={member.name} />
					</figure>
					<h4 class="leading-10 text-[#153558]">{member.name}</h4>
					{#if 'title' in member}
						<p class="text-base text-black"><strong>{member.title}</strong></p>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<style>
	ul {
		display: grid;
		gap: 33px;
		margin-bottom: 105px;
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
		color: var(--color-sky-blue);
	}
	.bio :global(h4) {
		margin: 0;
		font-size: 18px;
		line-height: 40px;
		color: #153558;
	}

	figure img {
		display: inline;
		vertical-align: baseline;
		width: 100%;
		border-radius: 27px;
		object-fit: cover;
		filter: grayscale(100%);
	}
</style>
