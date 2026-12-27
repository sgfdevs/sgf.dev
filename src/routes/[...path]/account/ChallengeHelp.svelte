<script lang="ts">
	let dialog: HTMLDialogElement;
</script>

<button
	type="button"
	class="font-light underline"
	aria-haspopup="dialog"
	onclick={() => dialog.showModal()}
>
	Need Help?
</button>

<dialog
	bind:this={dialog}
	closedby="any"
	aria-labelledby="challenge-title"
	aria-describedby="challenge-help"
	class={[
		'm-auto w-[478px] max-w-none rounded-[5px] bg-white text-center backdrop:bg-black/40',
		'text-[16px] leading-[normal] font-normal tracking-[normal] text-black/64'
	]}
>
	<svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true" class="mx-auto mt-8 mb-5">
		<circle
			cx="44"
			cy="44"
			r="42"
			fill="none"
			stroke="#a5dc86"
			stroke-opacity=".2"
			stroke-width="4"
		/>
		<path
			d="M23 44L39 60L69 30"
			fill="none"
			stroke="#a5dc86"
			stroke-width="5"
			stroke-linecap="round"
		/>
	</svg>
	<h2
		id="challenge-title"
		class="mb-[13px] px-[16px] pt-[13px] text-[27px] font-semibold text-black/65"
	>
		The answer is SGF
	</h2>
	<div id="challenge-help" class="mx-[20px] text-left wrap-break-word">
		This is an attempt to crack down on spam submissions. Hopefully it works and you are not a robot
		sniffing out the answer to this riddle. Welp. See ya later.
	</div>
	<div class="mt-[13px] px-[21px] py-[18px] text-right">
		<button
			type="button"
			class={[
				'rounded-[5px] bg-[#7cd1f9] px-[24px] py-[10px] text-white',
				'focus:ring-2 focus:ring-[#2b72a5]/29 focus:ring-offset-1 focus:outline-none'
			]}
			onclick={() => dialog.close()}
		>
			OK
		</button>
	</div>
</dialog>

<style>
	dialog {
		animation: show 0.3s;
	}

	@media (max-width: 500px) {
		dialog {
			width: calc(100% - 20px);
		}
	}

	dialog button {
		font: 600 14px sans-serif;
	}

	dialog button:hover {
		background: #78cbf2;
	}

	dialog button:active {
		background: #70bce0;
	}

	path {
		stroke-dasharray: 66;
		animation: draw 0.75s;
	}

	@keyframes draw {
		0%,
		54% {
			stroke-dashoffset: 66;
		}
		to {
			stroke-dashoffset: 0;
		}
	}

	@keyframes show {
		1% {
			transform: scale(0.5);
		}
		45% {
			transform: scale(1.05);
		}
		80% {
			transform: scale(0.95);
		}
	}
</style>
