<script lang="ts">
	import BlockButton from './BlockButton.svelte';
	import type { HeroData } from './hero.server.ts';

	let { hero }: { hero: HeroData } = $props();
</script>

<section
	class="hero buttons-on-navy relative min-h-[353px] overflow-x-hidden rounded-[20px] px-site-edge text-white"
>
	<div class="relative px-[15px] md:px-[30px] lg:px-[50px] [@media(width>1400px)]:pl-[100px]">
		<div class="content">
			<h1 class="text-[20px] leading-[30px] md:text-[2em] md:leading-[43px]">
				{hero.heading}
			</h1>
			{#if hero.introduction?.trim()}
				<p>{hero.introduction}</p>
			{/if}
			{#if hero.button}
				<p>
					<BlockButton link={hero.button} size="wide" />
				</p>
			{/if}
		</div>
	</div>
</section>

<style>
	.hero {
		padding-block: 102px;
		background: #153558 url('/images/circuitry/circuit_graphic.svg#on-navy') 52vw center / 700px
			450px no-repeat;

		.content {
			max-width: 49%;
		}
	}

	@media (max-width: 1400px) {
		.hero {
			padding-block: 50px 96px;
			background-position: max(57vw, calc(58ch + 60px)) center;

			.content {
				max-width: 58ch;
			}
		}
	}

	@media (max-width: 768px) {
		.hero {
			padding-block: 130px 70px;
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
			padding-block: 170px 40px;
			background-image: none;

			&::after {
				content: '';
				position: absolute;
				top: -23px;
				left: 0;
				width: 100%;
				height: 180px;
				background: url('/images/circuitry/circuit_graphic.svg#on-navy') right bottom / 120%
					no-repeat;
			}
		}

		.hero .content,
		.hero p {
			max-width: 100%;
		}
	}
</style>
