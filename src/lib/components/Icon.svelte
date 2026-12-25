<script lang="ts">
	const glyphs = {
		bars: '\uf0c9',
		'chevron-down': '\uf078',
		times: '\uf00d'
	};

	let { name }: { name: keyof typeof glyphs } = $props();
</script>

<span class="font-icon leading-none font-black" aria-hidden="true">{glyphs[name]}</span>
