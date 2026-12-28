<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getAccount } from '#lib/account.ts';
	import Leadership from '#lib/components/editorial/Leadership.svelte';
	import CommunityBanner from '#lib/components/home/CommunityBanner.svelte';
	import Company from '#lib/components/jobs/Company.svelte';
	import Job from '#lib/components/jobs/Job.svelte';
	import Sponsors from '#lib/components/home/Sponsors.svelte';
	import DevNight from '#lib/components/home/DevNight.svelte';
	import Directory from '#lib/components/members/Directory.svelte';
	import FeaturedMembers from '#lib/components/home/FeaturedMembers.svelte';
	import Group from '#lib/components/groups/Group.svelte';
	import Groups from '#lib/components/groups/Groups.svelte';
	import Jobs from '#lib/components/jobs/Jobs.svelte';
	import MemberProfile from '#lib/components/members/MemberProfile.svelte';
	import AccountPage from './account/AccountPage.svelte';
	import PageBlocks from './blocks/PageBlocks.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const account = getAccount();
	const profileSession = $derived.by(() => {
		const { profile, requestToken } = account.current ?? {};
		if (profile && requestToken) {
			return { profile, requestToken };
		}
	});

	$effect(() => {
		const login = data.accountLinks.login;
		if (!data.profileEditor || account.current?.name !== null || !login) {
			return;
		}

		const loginPath = new URL(login, page.url.origin).pathname;
		if (loginPath !== page.url.pathname && `${loginPath}/` !== page.url.pathname) {
			void goto(login, { replace: true });
		}
	});

	const title = $derived.by(() => {
		if (data.titleTag?.trim()) {
			return data.titleTag;
		}
		if (!data.titleTemplate?.trim()) {
			return data.name;
		}
		return data.titleTemplate.replace(/\{pageTitle\}|\{siteName\}/g, (token) =>
			token === '{pageTitle}' ? data.name : data.siteName
		);
	});
	const description = $derived(
		data.description?.trim() ? data.description : data.defaultDescription
	);
	const socialImage = $derived(data.socialImage || data.defaultSocialImage);
</script>

<svelte:head>
	<title>{title}</title>
	<meta property="og:title" content={title} />
	<meta property="og:site_name" content={data.siteName} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={data.profile ? decodeURI(data.pageUrl) : data.pageUrl} />
	{#if socialImage}
		<meta property="og:image" content={socialImage} />
	{/if}
	{#if description?.trim()}
		<meta name="description" content={description} />
		<meta property="og:description" content={description} />
	{/if}
</svelte:head>

{#if data.contentType === 'home'}
	{#if data.devNight}
		<DevNight event={data.devNight} />
	{/if}
	<FeaturedMembers featured={data.featured} />
	<Sponsors sponsors={data.sponsors} sponsorshipUrl={data.sponsorshipUrl} />
	<CommunityBanner />
{:else if data.account}
	{const attempt = $derived(form?.kind === data.account.kind ? form : null)}
	{#key page.url.pathname + page.url.search}
		<AccountPage account={data.account} links={data.accountLinks} {attempt} />
	{/key}
{:else if data.contentType === 'profile'}
	{#if data.profileEditor && account.unavailable}
		<p class="mx-auto w-full max-w-site" role="alert">Accounts are temporarily unavailable</p>
	{:else if !import.meta.env.SSR && data.profileEditor}
		{#await import('./account/ProfileForm.svelte') then { default: ProfileForm }}
			{#if profileSession}
				{#key profileSession.profile}
					<ProfileForm
						{...profileSession}
						publishedHref={data.accountLinks.profile}
						errors={form?.kind === 'profile' ? form.errors : undefined}
					/>
				{/key}
			{/if}
		{:catch}
			{#if profileSession}
				<p class="mx-auto w-full max-w-site" role="alert">Accounts are temporarily unavailable</p>
			{/if}
		{/await}
	{/if}
{:else if data.contentType === 'directory'}
	<Directory directory={data.directory} />
{:else if data.contentType === 'groups'}
	<Groups groups={data.groups} />
{:else if data.contentType === 'group'}
	{#key data.pageUrl}
		<Group name={data.name} group={data.group} />
	{/key}
{:else if data.profile}
	{#key data.pageUrl}
		<MemberProfile profile={data.profile} />
	{/key}
{:else if data.contentType === 'company'}
	<article class="editorial isolate">
		{#key data.pageUrl}
			<Company company={data.company} name={data.name} />
		{/key}
	</article>
{:else if data.contentType === 'job'}
	<article class="editorial site-container">
		<Job job={data.job} />
	</article>
{:else if data.contentType === 'jobs'}
	<Jobs jobs={data.jobs} sponsorshipUrl={data.sponsorshipUrl} />
{:else if data.contentType === 'leadership'}
	<Leadership members={data.leadership} />
{:else if data.contentType === 'about'}
	<PageBlocks blocks={data.blocks} />
{:else}
	<div class="simple-page">
		<header class="mx-site-edge">
			<h1 class="my-[0.67em] text-[2em]">{data.name}</h1>
		</header>
		<PageBlocks blocks={data.blocks} />
	</div>
{/if}

<style>
	.simple-page {
		--spacing-site-edge: max(30px, (100% - 920px) / 2);

		@media (width >= 64rem) {
			--spacing-site-edge: max(50px, (100% - 920px) / 2);
		}
	}
</style>
