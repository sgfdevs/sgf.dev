<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const title = $derived.by(() => {
		if (data.titleTag?.trim()) return data.titleTag;
		if (!data.titleTemplate?.trim()) return data.name;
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
	<meta property="og:url" content={data.pageUrl} />
	{#if socialImage}
		<meta property="og:image" content={socialImage} />
	{/if}
	{#if description?.trim()}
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
	<div class="site-container">
		<article class="mx-auto max-w-[920px]">
			{#if data.logo}
				<img {...data.logo} alt="" class="mt-0 max-h-32 w-auto object-contain" />
			{/if}
			<h1>{data.name}</h1>
			{#if data.body}
				{@html data.body}
			{/if}
		</article>
	</div>
{/if}

<style>
	article {
		:global(h1) {
			font-size: 2em;
			margin-block: 0.67em;
		}
		:global(h2) {
			font-size: 1.5em;
			margin-block: 0.83em;
		}
		:global(h3) {
			font-size: 1.17em;
			margin-block: 1em;
		}
		:global(h4) {
			font-size: 1em;
			margin-block: 1.33em;
		}
		:global(h5) {
			font-size: 0.83em;
			margin-block: 1.67em;
		}
		:global(h6) {
			font-size: 0.67em;
			margin-block: 2.33em;
		}
		:global(a) {
			color: var(--color-sky-blue);
		}
		:global(p),
		:global(pre),
		:global(ol),
		:global(dl) {
			margin-block: 1em;
		}
		:global(ol) {
			list-style: decimal;
			padding-left: 2.5rem;
		}
		:global(dd) {
			margin-left: 2.5rem;
		}
		:global(blockquote) {
			margin: 1em 2.5rem;
		}
		:global(code),
		:global(pre) {
			font: 1em monospace;
		}
		:global(pre) {
			white-space: pre-wrap;
			overflow-wrap: break-word;
		}
	}
</style>
