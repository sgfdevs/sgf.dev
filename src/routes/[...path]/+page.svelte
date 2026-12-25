<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.title}</title>
	{#if data.socialImage}
		<meta property="og:image" content={data.socialImage} />
	{/if}
	{#if data.description}
		<meta name="description" content={data.description} />
	{/if}
</svelte:head>

{#if data.contentType === 'home'}
	<main class="grid min-h-dvh place-items-center p-6">
		<h1>
			<img src="/images/logo.svg" alt="Springfield Devs" width="248" height="94" />
		</h1>
	</main>
{:else}
	<main class="mx-auto max-w-5xl px-6 py-12">
		<article
			class="prose-links:text-navy prose prose-lg max-w-none wrap-anywhere text-navy prose-headings:text-navy"
		>
			{#if data.logo}
				<img {...data.logo} alt="" class="mt-0 max-h-32 w-auto object-contain" />
			{/if}
			<h1 class="text-4xl font-bold">{data.name}</h1>
			{#if data.body}
				{@html data.body}
			{/if}
		</article>
	</main>
{/if}
