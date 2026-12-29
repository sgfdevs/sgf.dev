<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { onDestroy } from 'svelte';
	import FeedbackDialog from '#lib/components/FeedbackDialog.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import {
		confirmation,
		signupAccepted,
		signupError,
		validNewsletterEmail
	} from '#lib/newsletter.ts';

	let pending: AbortController | undefined;
	onDestroy(() => pending?.abort());

	let email: HTMLInputElement;
	let honeypot: HTMLInputElement;
	let open = $state(false);
	let closedByNavigation = false;
	let requestState = $state<'idle' | 'pending' | 'failed'>('idle');
	let accepted = $state(false);

	afterNavigate(({ type, shallow }) => {
		if (type !== 'enter' && !shallow) {
			pending?.abort();
			requestState = 'idle';
			closedByNavigation = open;
			open = false;
			email.form?.reset();
		}
	});

	function onCloseAutoFocus(event: Event) {
		if (closedByNavigation) {
			event.preventDefault();
		}
	}

	function showResult(success: boolean) {
		closedByNavigation = false;
		accepted = success;
		open = true;
	}

	async function signup(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		if (requestState === 'pending') {
			return;
		}

		const address = email.value;
		if (!validNewsletterEmail(address)) {
			requestState = 'idle';
			showResult(false);
			return;
		}

		const controller = new AbortController();
		pending = controller;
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
		showResult(true);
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
			placeholder="you@example.com"
			autocomplete="email"
			class={[
				'mb-[25px] w-full border-b-2 border-[#cbcbcb] py-2.5 font-control leading-[normal] font-normal text-black',
				'placeholder:text-muted-foreground focus:border-black focus:field-outline'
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

	<Button
		type="submit"
		class="font-control text-sm leading-[normal] focus-visible:outline-offset-3"
	>
		Sign Up
	</Button>
	<span class="sr-only" role="status">
		{#if requestState === 'failed'}
			{signupError}
		{/if}
	</span>
</form>

<Dialog.Root bind:open>
	<FeedbackDialog
		title={accepted ? 'Check your email' : 'Whoops'}
		error={!accepted}
		{onCloseAutoFocus}
	>
		{accepted ? confirmation : signupError}
	</FeedbackDialog>
</Dialog.Root>
