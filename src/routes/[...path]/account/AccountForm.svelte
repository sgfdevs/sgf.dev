<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { getAccount } from '#lib/account.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Field as FormField, FieldError } from '#lib/components/ui/field/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import type { ActionData, PageData } from '../$types';
	import { actionSearch } from './action-search.ts';
	import ChallengeHelp from './ChallengeHelp.svelte';
	import { fieldError, fields, labels, type AccountKind, type Field } from './validation.ts';
	import './forms.css';

	let {
		account,
		links,
		attempt
	}: {
		account: NonNullable<PageData['account']>;
		links: PageData['accountLinks'];
		attempt: Extract<ActionData, { kind: AccountKind }> | null;
	} = $props();

	const submitLabels = {
		login: 'Login',
		register: 'Get Started!',
		forgottenPassword: 'Send reset link',
		resetPassword: 'Update password'
	};
	const inputTypes: Partial<Record<Field, 'email' | 'password'>> = {
		Email: 'email',
		Password: 'password',
		ConfirmPassword: 'password'
	};

	const context = getAccount();
	const requestToken = $derived(context.current?.requestToken);
	const message = $derived(context.current?.message);
	const kind = $derived(account.kind);
	const hints = $derived({
		FirstName: { placeholder: 'Your first name', autocomplete: 'given-name' },
		LastName: { placeholder: 'Your last name', autocomplete: 'family-name' },
		Email: { placeholder: 'you@example.com', autocomplete: 'email' },
		Username: {
			placeholder: kind === 'login' ? 'Your username' : 'Letters and numbers only',
			autocomplete: 'username'
		},
		Password: {
			placeholder: kind === 'login' ? 'Your password' : 'Choose a new password',
			autocomplete: kind === 'login' ? 'off' : 'new-password'
		},
		ConfirmPassword: { placeholder: 'Repeat your password', autocomplete: 'new-password' },
		ChallengeQuestion: { placeholder: 'Three-letter airport code', autocomplete: 'off' }
	} as const);

	const errors = $derived(attempt?.errors);
	const summaryErrors = $derived(
		account.invalidLink && errors ? Object.values(errors).flat() : errors?.['']
	);
	let messages: Partial<Record<Field, string>> = $derived(
		Object.fromEntries(fields[kind].map((name) => [name, errors?.[name]?.[0]]))
	);

	function validate(name: Field, input: HTMLInputElement) {
		const password =
			name === 'ConfirmPassword'
				? input.form?.querySelector<HTMLInputElement>('[name="Password"]')
				: null;
		if (input.validity.typeMismatch) {
			return 'The Email field is not a valid e-mail address.';
		}
		return fieldError(kind, name, input.value, password?.value) ?? '';
	}

	function checkField(name: Field, input: HTMLInputElement) {
		if (messages[name] !== undefined) {
			messages = { ...messages, [name]: validate(name, input) };
		}
	}

	function leaveField(name: Field, input: HTMLInputElement) {
		if (input.value || messages[name] !== undefined) {
			messages = { ...messages, [name]: validate(name, input) };
		}

		if (kind === 'resetPassword' && name === 'Password') {
			const confirmation = input.form?.elements.namedItem('ConfirmPassword');
			if (confirmation instanceof HTMLInputElement) {
				checkField('ConfirmPassword', confirmation);
			}
		}
	}

	let pending = $state<AbortController>();

	function abortPending() {
		pending?.abort();
		pending = undefined;
	}

	beforeNavigate(abortPending);

	const submit: SubmitFunction = ({ formElement, cancel, controller }) => {
		if (!requestToken || account.disabled || pending || navigating.to) {
			cancel();
			return;
		}

		let firstInvalid: HTMLInputElement | undefined;
		const next: Partial<Record<Field, string>> = {};
		for (const name of fields[kind]) {
			const input = formElement.elements.namedItem(name);
			if (!(input instanceof HTMLInputElement)) {
				continue;
			}
			next[name] = validate(name, input);
			if (next[name]) {
				firstInvalid ??= input;
			}
		}
		messages = next;
		if (firstInvalid) {
			cancel();
			firstInvalid.focus();
			return;
		}

		pending = controller;
		return async ({ result, update }) => {
			if (controller.signal.aborted) {
				return;
			}

			try {
				await update({ navigate: false });
				if (result.type === 'failure' && !navigating.to) {
					for (const input of formElement.querySelectorAll<HTMLInputElement>(
						'input[type="password"]'
					)) {
						input.value = '';
					}
					window.scrollTo(0, 0);
				}
			} finally {
				if (pending === controller) {
					pending = undefined;
				}
			}
		};
	};
</script>

{#snippet summary()}
	{#if summaryErrors?.length}
		<ul class="validation-summary-errors font-bold text-[#f00]" role="alert">
			{#each summaryErrors as error}
				<li>{error}</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet backToLogin()}
	{#if links.login}
		<p><a href={links.login}>Back to login</a></p>
	{/if}
{/snippet}

<div class="site-container">
	{#if kind === 'login'}
		{#if message === 'reset'}
			<p class="my-[1em]" role="status">Your password has been updated. Please log in.</p>
		{:else}
			<div class="mt-[1em]"></div>
		{/if}
	{/if}
	<div class="account-form mx-auto max-w-[675px] [&_p_a]:link-sweep">
		{#if kind === 'register'}
			<header class="mb-[1.5em]">
				<h1 class="mt-[0.67em] text-[2em]">Get started with your account</h1>
				<p>
					Meet your peers. Engage with experts. Iron sharpening iron, you get it. Do it all with a
					membership to Springfield Devs.
					{#if links.login}
						Already have an account? <a href={links.login}>Log in</a>
					{/if}
				</p>
				{@render summary()}
			</header>
		{:else if message === 'recovered'}
			<header class="mb-[1.5em]" role="status">
				<h1 class="mt-[0.67em] text-[2em]">Check your email</h1>
				<p>If an account exists for that email, we sent a reset link.</p>
				{@render backToLogin()}
			</header>
		{:else if kind === 'forgottenPassword'}
			<header class="mb-[1.5em]">
				<h1 class="mt-[0.67em] text-[2em]">Forgot your password?</h1>
				<p>Enter the email address tied to your account and we will send you a reset link.</p>
				{@render summary()}
			</header>
		{:else if kind === 'resetPassword'}
			<header class="mb-[1.5em]">
				<h1 class="mt-[0.67em] text-[2em]">Reset your password</h1>
				<p>Choose a new password for your Springfield Devs account.</p>
			</header>
		{/if}

		{#if account.invalidLink}
			{#if errors}
				{@render summary()}
			{:else}
				<p>This reset link is invalid or has expired.</p>
			{/if}
			{#if links.forgottenPassword}
				<p><a href={links.forgottenPassword}>Request a new reset link</a></p>
			{/if}
		{:else if message !== 'recovered' && context.unavailable}
			<p role="alert">Accounts are temporarily unavailable</p>
		{:else if message !== 'recovered' && context.current}
			<form
				method="post"
				action={actionSearch(kind, page.url, links[kind])}
				novalidate
				{@attach enhance(submit)}
				{@attach () => abortPending}
			>
				{#if requestToken}
					<input type="hidden" name="__RequestVerificationToken" value={requestToken} />
				{/if}
				{#if kind === 'login' || kind === 'resetPassword'}
					{@render summary()}
				{/if}
				{#if kind === 'resetPassword'}
					<input type="hidden" name="MemberId" value={page.url.searchParams.get('memberId')} />
					<input type="hidden" name="Token" value={page.url.searchParams.get('token')} />
				{/if}
				{#each fields[kind] as name}
					{const id = $derived(kind === 'login' ? name.toLowerCase() : name)}
					{const type = $derived(inputTypes[name] ?? 'text')}
					<FormField data-invalid={!!messages[name]}>
						{#if name === 'ChallengeQuestion'}
							<div class="label">
								<Label for={id} style="display: inline">
									Null Check
									<span class="font-light">(What is the Springfield, MO Airport Code?)</span>
								</Label>
								<ChallengeHelp />
							</div>
						{:else}
							<Label for={id}>{labels[name]}</Label>
						{/if}
						<Input
							{id}
							{name}
							{type}
							{...hints[name]}
							maxlength={kind === 'login' && type === 'password' ? 256 : undefined}
							required
							aria-invalid={!!messages[name]}
							aria-describedby="{id}-error"
							onblur={(event) => leaveField(name, event.currentTarget)}
							oninput={(event) => checkField(name, event.currentTarget)}
						/>
						<FieldError id="{id}-error" aria-live="polite">
							{messages[name] ?? ''}
						</FieldError>
					</FormField>
				{/each}
				<footer class="flex items-start">
					<Button type="submit" disabled={!requestToken || account.disabled || !!pending}>
						{submitLabels[kind]}
					</Button>
					{#if kind === 'register'}
						<p>
							By clicking the "get started" button, you are creating a Springfield Devs account, and
							you agree to Springfield Devs
							{#if account.codeOfConduct}
								<a href={account.codeOfConduct} target="_blank" rel="noopener">Code of Conduct</a>.
							{:else}
								Code of Conduct.
							{/if}
						</p>
					{:else if kind !== 'login'}
						{@render backToLogin()}
					{/if}
				</footer>
				{#if kind === 'login' && links.forgottenPassword}
					<footer class="mt-[25px] flex">
						<p><a href={links.forgottenPassword}>Forgot your password?</a></p>
					</footer>
				{/if}
			</form>
		{/if}
	</div>
	<div class="mt-[75px]"></div>
</div>
