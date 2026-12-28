<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';

	const copy = $derived.by(() => {
		if (page.status === 404) {
			return { heading: 'Page not found', message: 'Check the address and try again.' };
		}
		if (page.status < 500) {
			return { heading: 'Request failed', message: 'Check your request and try again.' };
		}
		return { heading: 'Page unavailable', message: 'Please try again later.' };
	});
</script>

<svelte:head>
	<title>{page.status}: {copy.heading}</title>
</svelte:head>

<div
	class="buttons-on-navy mb-10 flex flex-1 flex-col items-center justify-center rounded-card bg-navy px-6 py-16 text-center text-white"
>
	<h1 class="text-4xl">
		<span class="block text-8xl text-sky-on-dark">{page.status}</span>
		{copy.heading}
	</h1>
	<p class="mt-3 mb-6">{copy.message}</p>
	<Button href={page.data['homeUrl'] ?? '/'}>Go home</Button>
</div>
