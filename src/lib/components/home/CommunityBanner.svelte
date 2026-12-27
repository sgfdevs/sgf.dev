<section
	class={[
		'relative min-h-[353px] overflow-hidden px-[30px]',
		'before:absolute before:inset-x-0 before:top-0 before:z-10 before:h-[30px] before:rounded-b-card before:bg-navy',
		'lg:px-[50px] [&_a:focus-visible]:outline-none'
	]}
>
	<div
		class="max-w-[65%] [@media(max-width:768px)]:max-w-[795px] [@media(width>1400px)]:max-w-[43%]"
	>
		<h1 class="mt-[1em] text-4xl/[43px] text-[#153558]">
			Educating, inspiring and supporting developers, agencies and professionals in the Greater
			Springfield, MO area.
		</h1>
		<p class="my-[1em]">
			Springfield Devs is a non-profit organization focused on growing and fostering the developer
			community in Southwest Missouri since 2014. The first Wednesday of every month we host Dev
			Night where several local groups present on their related topics. These events are hosted
			in-person at the efactory and streamed live online. Dev Nights are always free events and
			food/beverages are served. Join our Meetup to receive notifications on the next Dev Night.
		</p>
		<p class="my-[1em]">
			<a
				class="inline-flex h-10 items-center rounded-full bg-sky-blue px-6 text-sm/[inherit] font-semibold text-white"
				href="https://www.meetup.com/sgfdevs/"
				target="_blank"
				rel="noopener"
			>
				SGF Devs Meetup
			</a>
		</p>
		<p class="my-[1em]">
			And the party doesn't stop after Dev Night. Join our Discord server to keep the convos
			rolling.
		</p>
		<p class="my-[1em]">
			<a
				class="inline-flex h-10 items-center rounded-full bg-sky-blue px-6 text-sm/[inherit] font-semibold text-white"
				href="https://discord.sgf.dev/"
				target="_blank"
				rel="noopener"
			>
				SGF Devs Discord
			</a>
		</p>
	</div>
</section>

<style>
	section {
		padding-block: 140px 96px;
		background: url('/images/circuitry/circuit_graphic.svg') 70vw center no-repeat;
	}

	@media (width > 1400px) {
		section {
			padding-block: 180px 102px;
			background-position: right center;
		}
	}

	@media (width <= 768px) {
		section {
			padding-block: 130px 70px;
			background-position: 65vw 80%;
			background-size: 568px 257px;
		}
	}

	@media (767px < width <= 768px) {
		h1 {
			font-size: 30px;
			line-height: 37px;
		}

		p {
			max-width: 450px;
		}
	}

	@media (width <= 767px) {
		h1 {
			font-size: 20px;
			line-height: 30px;
		}

		section {
			padding-block: 153px 40px;
			background-image: none;
		}

		section::after {
			content: '';
			position: absolute;
			inset: -23px 0 auto;
			height: 180px;
			background: url('/images/circuitry/circuit_graphic.svg') right bottom / 120% auto no-repeat;
		}
	}
</style>
