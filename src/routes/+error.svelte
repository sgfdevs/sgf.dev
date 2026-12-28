<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
</script>

<svelte:head>
	<title>{page.status === 404 ? '404: Page not found' : page.status}</title>
</svelte:head>

{#if page.status === 404}
	<div
		class="buttons-on-navy mb-10 flex flex-1 flex-col items-center justify-center rounded-card bg-navy px-6 py-16 text-center text-white"
	>
		<h1 class="text-4xl">
			<span class="block text-8xl text-sky-on-dark">404</span>
			Page not found
		</h1>
		<p class="mt-3 mb-6">Check the address and try again.</p>
		<Button href={page.data['homeUrl'] ?? '/'}>Go home</Button>
	</div>
{:else}
	<h1>{page.status}</h1>
	<p>{page.error?.message}</p>
{/if}
