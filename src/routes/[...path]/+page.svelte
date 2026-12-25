<script lang="ts">
	import { page } from '$app/state';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const title = $derived(
		data.titleTag ||
			data.titleTemplate?.replace(/\{pageTitle\}|\{siteName\}/g, (token) =>
				token === '{pageTitle}' ? data.name : data.siteName
			) ||
			data.name
	);
	const description = $derived(data.description || data.defaultDescription);
	const socialImage = $derived(data.socialImage || data.defaultSocialImage);
</script>

<svelte:head>
	<title>{title}</title>
	<meta property="og:title" content={title} />
	<meta property="og:site_name" content={data.siteName} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={page.url.origin + page.url.pathname} />
	{#if socialImage}
		<meta property="og:image" content={socialImage} />
	{/if}
	{#if description}
		<meta name="description" content={description} />
		<meta property="og:description" content={description} />
	{/if}
</svelte:head>

{#if data.contentType === 'home'}
	<div class="grid flex-1 place-items-center p-6">
		<h1>
			<img src="/images/logo.svg" alt={data.siteName} width="248" height="94" />
		</h1>
	</div>
{:else}
	<div class="site-container pt-6 pb-12">
		<article
			class="mx-auto prose prose-lg max-w-[920px] wrap-anywhere text-body prose-headings:text-body prose-a:font-normal prose-a:text-sky-blue prose-a:no-underline"
		>
			{#if data.logo}
				<img {...data.logo} alt="" class="mt-0 max-h-32 w-auto object-contain" />
			{/if}
			<h1 class="mb-4 text-4xl font-bold">{data.name}</h1>
			{#if data.body}
				{@html data.body}
			{/if}
		</article>
	</div>
{/if}
