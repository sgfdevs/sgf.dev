<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import {
		confirmation,
		signupAccepted,
		signupError,
		validNewsletterEmail
	} from '#lib/newsletter.ts';

	const controller = new AbortController();
	onDestroy(() => controller.abort());

	let email: HTMLInputElement;
	let honeypot: HTMLInputElement;
	let dialog: HTMLDialogElement;
	let requestState = $state<'idle' | 'pending' | 'failed'>('idle');
	let accepted = $state(false);

	function keepFocusOnOk(event: KeyboardEvent) {
		if (event.key === 'Tab') {
			event.preventDefault();
		}
	}

	async function showResult(success: boolean) {
		accepted = success;
		await tick();
		if (!controller.signal.aborted) {
			dialog.showModal();
		}
	}

	async function signup(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		if (requestState === 'pending') {
			return;
		}

		const address = email.value;
		if (!validNewsletterEmail(address)) {
			requestState = 'idle';
			await showResult(false);
			return;
		}

		requestState = 'pending';
		const response = await fetch(event.currentTarget.action, {
			method: 'POST',
			mode: 'same-origin',
			credentials: 'omit',
			cache: 'no-store',
			redirect: 'error',
			signal: controller.signal,
			body: new URLSearchParams({ email: address, name: honeypot.value })
		}).catch(() => null);

		if (controller.signal.aborted) {
			return;
		}

		if (!response || !signupAccepted(response)) {
			requestState = 'failed';
			return;
		}

		requestState = 'idle';
		if (email.value === address) {
			email.value = '';
		}
		await showResult(true);
	}
</script>

<form
	id="updates_subscribe"
	action="/api/newsletter/signup"
	method="post"
	onsubmit={signup}
	aria-busy={requestState === 'pending'}
>
	<div>
		<label
			for="newsletter-email"
			class="mb-2.5 block text-sm leading-3 font-bold tracking-[0.5px] uppercase"
		>
			Email
		</label>
		<input
			id="newsletter-email"
			bind:this={email}
			type="text"
			name="email"
			placeholder="laurie.bream@raviga.com"
			class={[
				'mb-[25px] w-full border-b-2 border-[#cbcbcb] py-2.5 font-control leading-[normal] font-normal text-black',
				'placeholder:text-black/25 focus:border-black focus:outline-none'
			]}
		/>
		<div class="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
			<label for="newsletter-name">Leave this field empty</label>
			<input
				id="newsletter-name"
				bind:this={honeypot}
				type="text"
				name="name"
				tabindex="-1"
				autocomplete="off"
				class="font-control leading-[normal]"
			/>
		</div>
	</div>

	<button
		type="submit"
		class="inline-flex h-10 items-center rounded-full bg-sky-blue px-6 font-control text-sm leading-[normal] font-semibold text-white focus-visible:outline-offset-3"
	>
		Sign Up
	</button>
	<span class="sr-only" role="status">
		{#if requestState === 'failed'}
			{signupError}
		{/if}
	</span>
</form>

<dialog
	bind:this={dialog}
	closedby="any"
	aria-labelledby="newsletter-title"
	aria-describedby="newsletter-message"
	class="m-auto w-[478px] max-w-none rounded-[5px] bg-white text-center backdrop:bg-black/40 max-[501px]:w-[calc(100%-20px)]"
>
	<svg
		aria-hidden="true"
		viewBox="0 0 88 88"
		class="mx-auto mt-8 mb-5 size-22"
		fill="none"
		stroke-width="4"
	>
		{#if accepted}
			<circle cx="44" cy="44" r="42" stroke="#a5dc86" stroke-opacity="0.2" />
			<path
				class="check"
				d="M22 45L37 60L70 27"
				stroke="#a5dc86"
				stroke-width="5"
				stroke-linecap="round"
				pathLength="1"
			/>
		{:else}
			<g class="error" stroke="#f27474">
				<circle cx="44" cy="44" r="42" />
				<path d="M29 29L59 59M29 59L59 29" stroke-width="5" stroke-linecap="round" />
			</g>
		{/if}
	</svg>
	<h2
		id="newsletter-title"
		class="mb-[13px] px-4 pt-[13px] text-[27px] leading-[normal] font-semibold text-black/65"
	>
		{accepted ? 'Check your email' : 'Whoops'}
	</h2>
	<p
		id="newsletter-message"
		class="inline-block max-w-[calc(100%-20px)] px-2.5 text-left align-top text-base leading-[normal] font-normal text-black/64"
	>
		{accepted ? confirmation : signupError}
	</p>
	<form method="dialog" class="mt-[13px] px-4 py-[13px] text-right">
		<button
			onkeydown={keepFocusOnOk}
			class={[
				'm-[5px] rounded-[5px] bg-[#7cd1f9] px-6 py-2.5 font-control text-sm leading-[normal] font-semibold text-white',
				'hover:bg-[#78cbf2] active:bg-[#70bce0]',
				'focus:shadow-[0_0_0_1px_white,0_0_0_3px_rgba(43,114,165,0.29)] focus:outline-none'
			]}
		>
			OK
		</button>
	</form>
</dialog>

<style>
	dialog[open] {
		animation: show-result 0.3s;
	}

	dialog[open] .check {
		stroke-dasharray: 1;
		animation: draw-check 0.35s 0.4s backwards;
	}

	dialog[open] .error {
		transform-origin: center;
		animation: show-error 0.5s;
	}

	dialog[open] .error path {
		transform-origin: center;
		animation: show-result 0.25s 0.25s backwards;
	}

	@keyframes draw-check {
		from {
			stroke-dashoffset: 1;
		}
	}

	@keyframes show-error {
		from {
			opacity: 0;
			transform: rotateX(100deg);
		}
	}

	@keyframes show-result {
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
