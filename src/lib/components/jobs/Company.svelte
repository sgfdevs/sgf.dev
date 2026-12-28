<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { markdownLinks } from '#lib/markdown-links.ts';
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
	class={[
		'detail-header',
		{ 'detail-art': !company.embed && (company.featuredImage || company.logo) }
	]}
>
	<div class="w-full max-lg:contents">
		<div>
			{#if company.logo}
				<img {...company.logo} alt={name} class="inline max-w-[min(275px,100%)] align-baseline" />
			{/if}
		</div>
		<div class="w-full">
			{#if company.headline}
				<h1>{company.headline}</h1>
			{/if}
			{#if company.website}
				<Button href={company.website} target="_blank" rel="noopener">Visit Site</Button>
			{/if}
		</div>
	</div>
	{#if company.embed || company.featuredImage}
		<div class="image detail-media">
			{#if company.embed}
				{@html company.embed}
			{:else if company.featuredImage}
				<img {...company.featuredImage} alt={name} />
			{/if}
		</div>
	{/if}
</header>

<section class="detail-tabs mx-detail flex flex-wrap justify-center lg:justify-start">
	<label for="tab-1" class="group">
		<input name="tabs" type="radio" id="tab-1" checked />
		<span class="link-sweep">About</span>
	</label>
	<div class="panel flex-col lg:flex-row">
		<div
			class="flex w-full flex-wrap md:flex-nowrap lg:order-2 lg:w-[33%] lg:flex-col lg:flex-wrap"
		>
			<div
				class="flex min-h-40 w-full flex-row-reverse flex-wrap items-start gap-x-2 rounded-4xl bg-divider p-8 wrap-anywhere md:order-2 md:max-lg:self-start lg:order-none"
			>
				{#if company.foundingSponsor}
					<div
						class="my-2 -mr-8 bg-sky-on-light pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)] lg:mr-[calc(min(1vmax,16px)-2rem)]"
					>
						Founding Sponsor
					</div>
				{/if}
				{#if company.location}
					<div class="my-2 mr-auto">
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
				<ul class="wrap-anywhere">
					{#each socials as social}
						{#if social.href}
							<li class="my-2">
								<a href={social.href} class="social-link" data-sveltekit-reload>
									<i
										aria-hidden="true"
										data-icon={social.icon}
										class={[
											'mr-2 inline-block align-middle text-[1.8rem]/[1.4] not-italic text-sky-on-light before:content-[attr(data-icon)]',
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
			<div class="w-full" {@attach markdownLinks(company.biography)}>
				<h3>Biography</h3>
				{@html company.biography}
			</div>
			{#if company.skills}
				<div class="w-full">
					<h3>Skills</h3>
					<div>
						{#each company.skills as skill}
							<Badge href={skill.href}>{skill.name}</Badge>{' '}
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</div>

	{#each ['Archive', 'Members', 'Jobs'] as tab, i}
		<label for="tab-{i + 2}" class="group">
			<input name="tabs" type="radio" id="tab-{i + 2}" />
			<span class="link-sweep">{tab}</span>
		</label>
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
			max-width: 100%;
			vertical-align: baseline;
			border: revert-layer;
		}
	}
	.image :global(h2) {
		font-size: 4rem;
		@media (width < 500px) {
			font-size: 2.5rem;
		}
		line-height: 1;
		margin: 2rem auto;
	}
	.image :global(a),
	section :global(a:not([data-slot='badge'])) {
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
