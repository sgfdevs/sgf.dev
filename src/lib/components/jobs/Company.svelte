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
	<div
		class={[
			'image w-3/4 flex-auto',
			'after:absolute after:top-[125px] after:right-0 after:-z-10 after:h-[200px] after:w-[300px] after:bg-navy',
			'min-[767px]:after:h-[340px] min-[767px]:after:w-[440px] min-[1024px]:after:w-[30%] lg:w-2/5'
		]}
	>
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
			<div class="h-40 w-full rounded-4xl bg-divider p-8 md:order-2 lg:order-none">
				{#if company.foundingSponsor}
					<div
						class="absolute right-[5vmax] my-2 bg-sky-blue pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)] lg:right-[6vmax]"
					>
						Founding Sponsor
					</div>
				{/if}
				{#if company.location}
					<div class="my-2">
						<i
							aria-hidden="true"
							class="mr-2 inline-block align-middle font-icon text-[1.8rem]/[1.4] font-black text-navy not-italic before:content-[attr(data-icon)]"
							data-icon="&#xf3c5;"
						></i>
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
								<a href={social.href} data-sveltekit-reload>
									<i
										aria-hidden="true"
										data-icon={social.icon}
										class={[
											'mr-2 inline-block align-middle text-[1.8rem]/[1.4] not-italic text-sky-blue before:content-[attr(data-icon)]',
											social.globe ? 'font-icon font-black' : 'font-brand font-normal'
										]}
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
								class="skill inline-flex h-10 items-center rounded-full border border-divider px-6 text-[14px] font-semibold text-black"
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
	.image :global(img) {
		display: inline;
		vertical-align: baseline;
		border-radius: 2rem;
	}
	@layer base {
		.image :global(iframe) {
			display: inline;
			vertical-align: baseline;
			border: revert-layer;
		}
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
</style>
