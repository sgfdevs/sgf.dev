<script lang="ts">
	import BlockButton from './BlockButton.svelte';
	import type { HeroData } from './hero.server.ts';

	let { hero }: { hero: HeroData } = $props();
</script>

<section class="hero relative min-h-[353px] overflow-x-hidden rounded-[20px] text-white">
	<div class="relative px-[15px] md:px-[30px] lg:px-[50px]">
		<div class="content">
			<h1 class="text-[20px] leading-[30px] md:text-[2em] md:leading-[43px]">
				{hero.heading}
			</h1>
			{#if hero.introduction?.trim()}
				<p>{hero.introduction}</p>
			{/if}
			{#if hero.button}
				<p>
					<BlockButton link={hero.button} classes="bg-sky-blue text-white md:px-9" />
				</p>
			{/if}
		</div>
	</div>
</section>

<style>
	.hero {
		padding: 102px 0 102px 50px;
		background: #153558 url('/images/circuitry/circuit_graphic.svg') 52vw center / 700px 450px
			no-repeat;

		.content {
			max-width: 49%;
		}
	}

	@media (max-width: 1400px) {
		.hero {
			padding: 50px 0 96px;
			background-position: 57vw center;

			.content {
				max-width: 58ch;
			}
		}
	}

	@media (max-width: 768px) {
		.hero {
			padding: 130px 0 70px;
			background-position: 65vw 80%;
			background-size: 568px 257px;

			.content {
				max-width: 795px;
			}
		}

		.hero p {
			max-width: 450px;
		}
	}

	@media (max-width: 767px) {
		.hero {
			padding: 170px 0 40px;
			background-image: none;

			&::after {
				content: '';
				position: absolute;
				top: -23px;
				left: 0;
				width: 100%;
				height: 180px;
				background: url('/images/circuitry/circuit_graphic.svg') right bottom / 120% no-repeat;
			}
		}

		.hero .content,
		.hero p {
			max-width: 100%;
		}
	}
</style>
