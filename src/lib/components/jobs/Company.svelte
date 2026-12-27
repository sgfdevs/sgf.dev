<script lang="ts">
	import type { CompanyData } from '#lib/server/pages/details.ts';

	let { company, name }: { company: CompanyData; name: string } = $props();
	const socials = $derived([
		{ href: company.website, label: company.website, icon: '\uf0ac', globe: true },
		{ href: company.twitter, label: 'Twitter', icon: '\uf099' },
		{ href: company.linkedIn, label: 'LinkedIn', icon: '\uf08c' },
		{ href: company.facebook, label: 'Facebook', icon: '\uf09a' },
		{ href: company.instagram, label: 'Instagram', icon: '\uf16d' }
	]);
</script>

<header
	class="flex flex-col flex-wrap items-center bg-[url('/images/circuitry/circuit_graphic.svg')] bg-position-[0%_-30%] bg-no-repeat py-8 text-center text-black lg:flex-row lg:flex-nowrap lg:bg-position-[60%_-35%] lg:pt-16 lg:text-left"
>
	<div class="order-2 w-full flex-auto lg:order-none lg:w-[33%]">
		{#if company.logo}
			<div><img {...company.logo} alt={name} class="inline max-w-[275px] align-baseline" /></div>
		{/if}
		{#if company.headline}
			<h1>{company.headline}</h1>
		{/if}
		{#if company.website}
			<a
				href={company.website}
				target="_blank"
				rel="noopener"
				class="inline-flex h-10 items-center rounded-full bg-sky-blue px-6 text-[14px] font-semibold text-white"
			>
				Visit Site
			</a>
		{/if}
	</div>
	<div class="image w-3/4 flex-auto lg:w-2/5">
		{#if company.embed}
			{@html company.embed}
		{:else if company.featuredImage}
			<img {...company.featuredImage} alt={name} />
		{/if}
	</div>
</header>

<section class="detail-tabs flex flex-wrap justify-center lg:justify-start">
	<input name="tabs" type="radio" id="tab-1" checked />
	<label for="tab-1">About</label>
	<div class="panel flex-col lg:flex-row">
		<div
			class="flex w-full flex-wrap md:flex-nowrap lg:order-2 lg:w-[33%] lg:flex-col lg:flex-wrap"
		>
			<div class="h-40 w-full rounded-[2rem] bg-[#e6e6e6] p-8 md:order-2 lg:order-none">
				{#if company.foundingSponsor}
					<div
						class="absolute right-[5vmax] my-2 bg-sky-blue pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)] lg:right-[6vmax]"
					>
						Founding Sponsor
					</div>
				{/if}
				{#if company.location}
					<div class="my-2">
						<i aria-hidden="true" class="font-icon font-black text-navy" data-icon="&#xf3c5;"></i>
						{company.location}
					</div>
				{/if}
			</div>
			<div class="w-full">
				<h3>Social</h3>
				<ul>
					{#each socials as social}
						{#if social.href}
							<li class="my-2">
								<a href={social.href}>
									<i
										aria-hidden="true"
										data-icon={social.icon}
										class={['text-sky-blue', social.globe ? 'font-icon font-black' : 'brand']}
									></i>
									{social.label}
								</a>
							</li>
						{/if}
					{/each}
				</ul>
			</div>
		</div>
		<div class="flex w-full flex-wrap lg:w-[66%] lg:flex-col lg:pr-8">
			<div class="w-full">
				<h3>Biography</h3>
				{@html company.biography}
			</div>
			{#if company.skills}
				<div class="w-full">
					<h3>Skills</h3>
					<div>
						{#each company.skills as skill}
							<a
								href={skill.href}
								class="skill inline-flex h-10 items-center rounded-full border border-[#e6e6e6] px-6 text-[14px] font-semibold text-black"
							>
								{skill.name}
							</a>{' '}
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</div>

	{#each ['Archive', 'Members', 'Jobs'] as tab, i}
		<input name="tabs" type="radio" id="tab-{i + 2}" />
		<label for="tab-{i + 2}">{tab}</label>
		<div class="panel flex-col">
			<h3>{tab}</h3>
			<p>Coming Soon.</p>
		</div>
	{/each}
</section>

<style>
	.image::after {
		content: '';
		position: absolute;
		z-index: -1;
		top: 125px;
		right: 0;
		width: 300px;
		height: 200px;
		background: var(--color-navy);

		@media (min-width: 767px) {
			width: 440px;
			height: 340px;
		}
		@media (min-width: 1024px) {
			width: 30%;
		}
	}
	.image :global(img) {
		display: inline;
		vertical-align: baseline;
		border-radius: 2rem;
	}
	.image :global(iframe) {
		display: inline;
		vertical-align: baseline;
		max-width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
	}
	.image :global(iframe:not([width])) {
		width: 100%;
	}
	.image :global(h2) {
		font-size: 4rem;
		line-height: 1;
		margin: 2rem auto;
	}
	.image :global(a),
	section :global(a:not(.skill)) {
		color: var(--color-navy);
		font-weight: 500;
		&:visited {
			color: inherit;
		}
		&:hover {
			color: var(--color-sky-blue);
		}
	}
	i {
		display: inline-block;
		font-size: 1.8rem;
		font-style: normal;
		line-height: 1.4;
		margin-right: 0.5rem;
		vertical-align: middle;
	}
	i::before {
		content: attr(data-icon);
	}
	.brand {
		font-family: 'Font Awesome 5 Brands';
		font-weight: 400;
	}
</style>
