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
	<h2 id="challenge-title">The answer is SGF</h2>
	<div id="challenge-help">
		This is an attempt to crack down on spam submissions. Hopefully it works and you are not a robot
		sniffing out the answer to this riddle. Welp. See ya later.
	</div>
	<div class="mt-[13px] px-[21px] py-[18px] text-right">
		<button type="button" onclick={() => dialog.close()}>OK</button>
	</div>
</dialog>

<style>
	dialog {
		width: 478px;
		max-width: none;
		margin: auto;
		border-radius: 5px;
		background: white;
		text-align: center;
		font-size: 16px;
		line-height: normal;
		letter-spacing: normal;
		font-weight: 400;
		color: rgb(0 0 0 / 64%);
		animation: show 0.3s;
	}

	@media (max-width: 500px) {
		dialog {
			width: calc(100% - 20px);
		}
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 40%);
	}

	h2 {
		padding: 13px 16px 0;
		margin-bottom: 13px;
		font-size: 27px;
		font-weight: 600;
		color: rgb(0 0 0 / 65%);
	}

	#challenge-help {
		text-align: left;
		margin-inline: 20px;
		overflow-wrap: break-word;
	}

	dialog button {
		background: #7cd1f9;
		border-radius: 5px;
		color: white;
		font: 600 14px sans-serif;
		padding: 10px 24px;
	}

	dialog button:hover {
		background: #78cbf2;
	}

	dialog button:active {
		background: #70bce0;
	}

	dialog button:focus {
		outline: none;
		box-shadow:
			0 0 0 1px white,
			0 0 0 3px rgb(43 114 165 / 29%);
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
