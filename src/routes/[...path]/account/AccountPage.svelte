<script lang="ts">
	import { getAccount } from '#lib/account.ts';
	import type { ActionData, PageData } from '../$types';
	import type { AccountKind } from './validation.ts';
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

	const context = getAccount();
	const message = $derived(context.current?.message);
	const kind = $derived(account.kind);
	const errors = $derived(attempt?.errors);
	const summaryErrors = $derived(
		account.invalidLink && errors ? Object.values(errors).flat() : errors?.['']
	);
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
		{:else if !import.meta.env.SSR && message !== 'recovered'}
			{#await import('./AccountForm.svelte') then { default: AccountForm }}
				{#if context.current}
					<AccountForm {account} {links} {errors} {summary} {backToLogin} />
				{/if}
			{:catch}
				{#if context.current}
					<p role="alert">Accounts are temporarily unavailable</p>
				{/if}
			{/await}
		{/if}
	</div>
	<div class="mt-[75px]"></div>
</div>
