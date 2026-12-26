<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import ChallengeHelp from './ChallengeHelp.svelte';
	import { fieldError, fields, labels, type AccountKind, type Field } from './validation.ts';
	import './forms.css';

	let {
		kind,
		links,
		requestToken,
		disabled,
		errors = {},
		values = {},
		message
	}: {
		kind: AccountKind;
		links: Partial<Record<AccountKind | 'codeOfConduct', string>>;
		requestToken: string;
		disabled: boolean;
		errors?: Record<string, string[]>;
		values?: Record<string, string>;
		message?: 'recovered' | 'reset';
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
	const loginPlaceholders: Partial<Record<Field, string>> = {
		Username: 'Username',
		Password: 'Enter your email...'
	};

	const memberId = $derived(page.url.searchParams.get('memberId'));
	const token = $derived(page.url.searchParams.get('token'));
	const invalidLink = $derived(kind === 'resetPassword' && (!memberId?.trim() || !token?.trim()));
	const recovered = $derived(kind === 'forgottenPassword' && message === 'recovered');
	let messages: Partial<Record<Field, string>> = $derived(
		Object.fromEntries(fields[kind].map((name) => [name, errors[name]?.[0]]))
	);

	function actionSearch(mode: 'native' | 'enhanced') {
		const native = mode === 'native';
		const params = new URLSearchParams(native ? page.url.search : '');
		const published = new URL(links[kind] ?? '', page.url.origin).searchParams;
		for (const [name, value] of published) {
			if (!native || !page.url.searchParams.has(name)) {
				params.append(name, value);
			}
		}

		for (const name of new Set(params.keys())) {
			if (name.startsWith('/') || name === 'memberId' || name === 'token') {
				params.delete(name);
			}
		}
		if (native && kind === 'resetPassword' && memberId && token) {
			params.set('memberId', memberId);
			params.set('token', token);
		}

		return params.size ? `?/${kind}&${params}` : `?/${kind}`;
	}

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

	const submit: SubmitFunction = ({ action, formElement, cancel, controller }) => {
		if (disabled || pending || navigating.to) {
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

		action.search = actionSearch('enhanced');
		pending = controller;
		return async ({ result, update }) => {
			if (controller.signal.aborted) {
				return;
			}

			try {
				await update({ navigate: false });
				if (result.type === 'failure' && !navigating.to) {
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
	{#if errors['']?.length}
		<ul class="validation-summary-errors" role="alert">
			{#each errors[''] as error}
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
	<div class="account-form">
		{#if kind === 'register'}
			<header>
				<h1>Get started with your account</h1>
				<p>
					Meet your peers. Engage with experts. Iron sharpening iron, you get it. Do it all with a
					membership to Springfield Devs.
					{#if links.login}
						Already have an account? <a href={links.login}>Log in</a>
					{/if}
				</p>
				{@render summary()}
			</header>
		{:else if recovered}
			<header role="status">
				<h1>Check your email</h1>
				<p>If an account exists for that email, we sent a reset link.</p>
				{@render backToLogin()}
			</header>
		{:else if kind === 'forgottenPassword'}
			<header>
				<h1>Forgot your password?</h1>
				<p>Enter the email address tied to your account and we will send you a reset link.</p>
				{@render summary()}
			</header>
		{:else if kind === 'resetPassword'}
			<header>
				<h1>Reset your password</h1>
				<p>Choose a new password for your Springfield Devs account.</p>
			</header>
		{/if}

		{#if invalidLink}
			<p>This reset link is invalid or has expired.</p>
			{#if links.forgottenPassword}
				<p><a href={links.forgottenPassword}>Request a new reset link</a></p>
			{/if}
		{:else if !recovered}
			{#key [kind, errors]}
				<form
					method="post"
					action={actionSearch('native')}
					novalidate
					{@attach enhance(submit)}
					{@attach () => abortPending}
				>
					<input type="hidden" name="__RequestVerificationToken" value={requestToken} />
					{#if kind === 'login' || kind === 'resetPassword'}
						{@render summary()}
					{/if}
					{#if kind === 'resetPassword'}
						<input type="hidden" name="MemberId" value={memberId} />
						<input type="hidden" name="Token" value={token} />
					{/if}
					{#each fields[kind] as name}
						{const id = $derived(kind === 'login' ? name.toLowerCase() : name)}
						{const type = $derived(inputTypes[name] ?? 'text')}
						<div class="field">
							{#if name === 'ChallengeQuestion'}
								<div class="label">
									<label for={id} style="display: inline">
										Null Check <span>(What is the Springfield, MO Airport Code?)</span>
									</label>
									<ChallengeHelp />
								</div>
							{:else}
								<label for={id}>{labels[name]}</label>
							{/if}
							<input
								{id}
								{name}
								{type}
								value={type === 'password' ? undefined : values[name]}
								placeholder={kind === 'login' ? loginPlaceholders[name] : undefined}
								maxlength={kind === 'login' && type === 'password' ? 256 : undefined}
								autocomplete={kind === 'login' && type === 'password' ? 'off' : undefined}
								required
								aria-invalid={!!messages[name]}
								aria-describedby="{id}-error"
								onblur={(event) => leaveField(name, event.currentTarget)}
								oninput={(event) => checkField(name, event.currentTarget)}
							/>
							<span id="{id}-error" class="field-validation-error" aria-live="polite">
								{messages[name] ?? ''}
							</span>
						</div>
					{/each}
					<footer>
						<button type="submit" disabled={disabled || !!pending}>{submitLabels[kind]}</button>
						{#if kind === 'register'}
							<p>
								By clicking the "get started" button, you are creating a Springfield Devs account,
								and you agree to Springfield Devs
								{#if links.codeOfConduct}
									<a href={links.codeOfConduct}>Code of Conduct</a>.
								{:else}
									Code of Conduct.
								{/if}
							</p>
						{:else if kind !== 'login'}
							{@render backToLogin()}
						{/if}
					</footer>
					{#if kind === 'login' && links.forgottenPassword}
						<footer class="mt-[25px]">
							<p><a href={links.forgottenPassword}>Forgot your password?</a></p>
						</footer>
					{/if}
				</form>
			{/key}
		{/if}
	</div>
	<div class="mt-[75px]"></div>
</div>
