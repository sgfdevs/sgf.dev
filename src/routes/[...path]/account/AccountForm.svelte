<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import type { Snippet } from 'svelte';
	import { getAccount } from '#lib/account.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Field as FormField, FieldError } from '#lib/components/ui/field/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import type { PageData } from '../$types';
	import { actionSearch } from './action-search.ts';
	import ChallengeHelp from './ChallengeHelp.svelte';
	import { fieldError, fields, labels, type AccountKind, type Field } from './validation.ts';

	let {
		account,
		links,
		errors,
		summary,
		backToLogin
	}: {
		account: NonNullable<PageData['account']>;
		links: PageData['accountLinks'];
		errors?: Record<string, string[]>;
		summary: Snippet;
		backToLogin: Snippet;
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
				if (result.type === 'redirect' && (kind === 'login' || kind === 'register')) {
					context.clear();
				}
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
				By clicking the "get started" button, you are creating a Springfield Devs account, and you
				agree to Springfield Devs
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
