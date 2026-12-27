<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { tick } from 'svelte';
	import { getAccount } from '#lib/account.ts';
	import type { SubmitFunction } from '../$types';
	import type {
		AccountProfileOutput,
		ProfileOptionOutput
	} from '#lib/server/api/generated/members.schemas.ts';
	import AboutEditor from './AboutEditor.svelte';
	import AvatarUpload from './AvatarUpload.svelte';
	import { actionSearch } from './action-search.ts';
	import './forms.css';

	let {
		profile,
		publishedHref,
		requestToken,
		errors: initialErrors = {}
	}: {
		profile: AccountProfileOutput;
		publishedHref: string | undefined;
		requestToken: string;
		errors?: Record<string, string[]>;
	} = $props();

	const account = getAccount();
	let errors = $derived(initialErrors);
	let pending = $state<AbortController>();
	let avatarField: HTMLDivElement;

	function sessionExpired() {
		account.current = { name: null, requestToken: null, message: undefined };
	}

	function abortPending() {
		pending?.abort();
		pending = undefined;
	}

	beforeNavigate(abortPending);

	const submit: SubmitFunction = ({ cancel, controller, formData, formElement }) => {
		if (pending || navigating.to) {
			cancel();
			return;
		}

		if (formData.get('ImageToken') === '') {
			cancel();
			avatarField.scrollIntoView({ block: 'center' });
			return;
		}

		pending = controller;
		return async ({ result, update }) => {
			if (controller.signal.aborted) {
				return;
			}

			try {
				if (result.type === 'success' || result.type === 'redirect') {
					await update({ navigate: false });
					return;
				}
				if (result.status === 401 || result.status === 403) {
					sessionExpired();
					return;
				}

				if (result.type === 'failure' && result.data?.kind === 'profile') {
					errors = result.data.errors;
				} else {
					errors = { '': ['Unable to update your profile. Please try again.'] };
				}

				await tick();
				if (!controller.signal.aborted) {
					formElement
						.querySelector('.validation-summary-errors, .field-validation-error')
						?.scrollIntoView({ block: 'center' });
				}
			} finally {
				if (pending === controller) {
					pending = undefined;
				}
			}
		};
	};
</script>

{#snippet validation(field: string)}
	{#if errors[field]?.length}
		<span id="{field}-error" class="field-validation-error" role="alert">
			{errors[field].join(' ')}
		</span>
	{/if}
{/snippet}

{#snippet textField(field: string, label: string, value: string | null | undefined)}
	{const id = $derived(field === 'Email' ? 'member.Email' : `member_${field}`)}
	{const invalid = $derived(Boolean(errors[field]?.length))}
	<div class="field">
		<label for={id}>{label}</label>
		<input
			type="text"
			{id}
			name={field === 'Email' ? 'email' : field}
			class="form-control"
			value={value ?? ''}
			aria-invalid={invalid}
			aria-describedby={invalid ? `${field}-error` : undefined}
		/>
		{@render validation(field)}
	</div>
{/snippet}

{#snippet choices(field: string, name: string, options: ProfileOptionOutput[], selected: string[])}
	<div class="field">
		<div class="checkbox_list" role="group" aria-labelledby={field}>
			<div class="label" id={field}>{field}</div>
			<ul>
				{#each options as option (option.key)}
					<li>
						<label>
							<input
								type="checkbox"
								{name}
								value={option.key}
								checked={selected.includes(option.key)}
							/>
							{option.label}
						</label>
					</li>
				{/each}
			</ul>
		</div>
		{#each selected as key (key)}
			<input type="hidden" name="original{field}" value={key} />
		{/each}
		{@render validation(field)}
	</div>
{/snippet}

{#snippet toggle(name: string, label: string, checked: boolean | undefined)}
	<div class="field">
		<div class="label" aria-hidden="true">{label}</div>
		<div class="sgf_toggle input">
			<input class="sr-only" type="checkbox" {name} id={name} value="true" {checked} />
			<label for={name}>{label}</label>
		</div>
		{@render validation(name)}
	</div>
{/snippet}

<div class="account-form w-full px-[15px]">
	<header>
		<h1>Edit your profile</h1>
	</header>

	{#if profile.image}
		<div class="field">
			<img src={profile.image} alt="" />
		</div>
	{/if}

	<form
		method="POST"
		action={actionSearch('profile', page.url, publishedHref)}
		autocomplete="off"
		{@attach enhance(submit)}
		{@attach () => abortPending}
	>
		<input type="hidden" name="__RequestVerificationToken" value={requestToken} />
		{#if errors['']?.length}
			<div class="validation-summary-errors" role="alert">{errors[''].join(' ')}</div>
		{/if}

		{@render textField('Email', 'Email', profile.email)}
		{@render textField('FirstName', 'First Name', profile.firstName)}
		{@render textField('LastName', 'Last Name', profile.lastName)}
		{@render textField('JobTitle', 'Job Title', profile.jobTitle)}

		<div class="profile_image_upload" bind:this={avatarField}>
			<div class="field" role="group" aria-labelledby="profile-image-label">
				<div class="label" id="profile-image-label">Update Profile Image</div>
				<div class="input mt-2.5">
					<AvatarUpload {requestToken} {sessionExpired} />
				</div>
				{@render validation('ImageToken')}
			</div>
		</div>

		<div class="field" style:display="block">
			<label for="AboutText">About Text</label>
			<div class="mt-[0.5em]">
				<AboutEditor value={profile.aboutText ?? ''} />
			</div>
			{@render validation('AboutText')}
		</div>

		{@render choices('Skills', 'skill', profile.skillOptions, profile.skills)}
		{@render choices('Groups', 'group', profile.groupOptions, profile.groups)}
		{@render textField('City', 'City', profile.city)}
		{@render textField('State', 'State', profile.state)}
		{@render toggle('AvailableForHire', 'Available For Hire', profile.availableForHire)}
		{@render toggle(
			'AvailableForContractWork',
			'Available For Contract Work',
			profile.availableForContractWork
		)}
		{@render textField('TwitterUrl', 'Twitter URL', profile.twitterUrl)}
		{@render textField('TwitchUrl', 'Twitch URL', profile.twitchUrl)}
		{@render textField('FacebookUrl', 'Facebook URL', profile.facebookUrl)}
		{@render textField('InstagramUrl', 'Instagram URL', profile.instagramUrl)}
		{@render textField('LinkedInUrl', 'LinkedIn URL', profile.linkedInUrl)}
		{@render textField('MeetupUrl', 'Meetup URL', profile.meetupUrl)}
		{@render textField('WebsiteUrl', 'Website URL', profile.websiteUrl)}
		{@render textField('YouTubeUrl', 'YouTube URL', profile.youTubeUrl)}

		<footer>
			<button class="button tall wide" type="submit" disabled={!!pending}>Save</button>
		</footer>
	</form>
	<div class="mt-[75px]"></div>
</div>

<style>
	.checkbox_list {
		margin-bottom: 35px;

		ul {
			margin-top: 10px;
			display: grid;
			grid-template-columns: repeat(3, 1fr);
			gap: 18px;
		}

		label {
			display: flex;
			align-items: center;
			font-weight: 400;
			cursor: pointer;
		}

		label::selection {
			background: transparent;
		}

		input {
			cursor: pointer;
			appearance: none;
			width: 27px;
			height: 27px;
			background: url('/images/checkbox_unchecked.svg');
			margin-right: 10px;
			flex-shrink: 0;
			align-self: flex-start;
		}

		input:checked {
			background: url('/images/checkbox_checked.svg');
		}
	}

	.sgf_toggle {
		label {
			margin-top: 5px;
			position: relative;
			text-indent: -9999px;
			width: 64px;
			height: 32px;
			background: #f0f0f0;
			border-radius: 32px;
			cursor: pointer;
			transition: background-color 0.3s;
		}

		input:focus-visible + label {
			outline: 2px solid var(--color-navy);
			outline-offset: 4px;
		}

		label::after {
			position: absolute;
			top: 3px;
			left: 4px;
			height: calc(100% - 6px);
			width: calc(50% - 6px);
			background: white;
			border-radius: 50%;
			z-index: 100;
			content: '';
			transition: 0.3s;
		}

		input:checked + label {
			background: var(--color-sky-blue);
		}

		input:checked + label::after {
			left: calc(100% - 4px);
			transform: translateX(-100%);
		}
	}
</style>
