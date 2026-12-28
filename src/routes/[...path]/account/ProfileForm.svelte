<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { tick } from 'svelte';
	import { getAccount } from '#lib/account.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
	import { Field, FieldError } from '#lib/components/ui/field/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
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
	const profileUrlHint = 'Paste your profile URL';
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
		<FieldError id="{field}-error">{errors[field].join(' ')}</FieldError>
	{/if}
{/snippet}

{#snippet textField(
	field: string,
	label: string,
	value: string | null | undefined,
	placeholder: string
)}
	{const id = $derived(field === 'Email' ? 'member.Email' : `member_${field}`)}
	{const invalid = $derived(Boolean(errors[field]?.length))}
	<Field data-invalid={invalid}>
		<Label for={id}>{label}</Label>
		<Input
			type="text"
			{id}
			name={field === 'Email' ? 'email' : field}
			class="form-control"
			{placeholder}
			value={value ?? ''}
			aria-invalid={invalid}
			aria-describedby={invalid ? `${field}-error` : undefined}
		/>
		{@render validation(field)}
	</Field>
{/snippet}

{#snippet choices(field: string, name: string, options: ProfileOptionOutput[], selected: string[])}
	<div class="field">
		<div class="checkbox_list mb-[35px]" role="group" aria-labelledby={field}>
			<div class="label" id={field}>{field}</div>
			<ul class="mt-[10px] grid grid-cols-2 gap-[18px] wrap-anywhere min-[500px]:grid-cols-3">
				{#each options as option (option.key)}
					{const id = $derived(`${name}-${option.key}`)}
					<li class="flex items-start">
						<Checkbox {id} {name} value={option.key} checked={selected.includes(option.key)} />
						<label
							for={id}
							class="flex-1 cursor-pointer items-center pl-[10px] selection:bg-transparent"
						>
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
		<div class="label" id="{name}-label">{label}</div>
		<Switch
			class="input mt-[5px] mb-[3px]"
			id={name}
			{name}
			value="true"
			{checked}
			aria-labelledby="{name}-label"
		/>
		{@render validation(name)}
	</div>
{/snippet}

<div class="account-form mx-auto w-full max-w-[675px] px-[15px]">
	<header class="mb-[1.5em]">
		<h1 class="mt-[0.67em] text-[2em]">Edit your profile</h1>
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
			<div class="validation-summary-errors font-bold text-[#f00]" role="alert">
				{errors[''].join(' ')}
			</div>
		{/if}

		{@render textField('Email', 'Email', profile.email, 'you@example.com')}
		{@render textField('FirstName', 'First Name', profile.firstName, 'Your first name')}
		{@render textField('LastName', 'Last Name', profile.lastName, 'Your last name')}
		{@render textField('JobTitle', 'Job Title', profile.jobTitle, 'Software developer')}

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
			<Label for="AboutText">About Text</Label>
			<div class="mt-[0.5em]">
				<AboutEditor value={profile.aboutText ?? ''} />
			</div>
			{@render validation('AboutText')}
		</div>

		{@render choices('Skills', 'skill', profile.skillOptions, profile.skills)}
		{@render choices('Groups', 'group', profile.groupOptions, profile.groups)}
		{@render textField('City', 'City', profile.city, 'Springfield')}
		{@render textField('State', 'State', profile.state, 'Missouri')}
		{@render toggle('AvailableForHire', 'Available For Hire', profile.availableForHire)}
		{@render toggle(
			'AvailableForContractWork',
			'Available For Contract Work',
			profile.availableForContractWork
		)}
		{@render textField('TwitterUrl', 'Twitter URL', profile.twitterUrl, profileUrlHint)}
		{@render textField('TwitchUrl', 'Twitch URL', profile.twitchUrl, profileUrlHint)}
		{@render textField('FacebookUrl', 'Facebook URL', profile.facebookUrl, profileUrlHint)}
		{@render textField('InstagramUrl', 'Instagram URL', profile.instagramUrl, profileUrlHint)}
		{@render textField('LinkedInUrl', 'LinkedIn URL', profile.linkedInUrl, profileUrlHint)}
		{@render textField('MeetupUrl', 'Meetup URL', profile.meetupUrl, profileUrlHint)}
		{@render textField('WebsiteUrl', 'Website URL', profile.websiteUrl, 'https://example.com')}
		{@render textField('YouTubeUrl', 'YouTube URL', profile.youTubeUrl, profileUrlHint)}

		<footer class="flex">
			<Button type="submit" disabled={!!pending}>Save</Button>
		</footer>
	</form>
	<div class="mt-[75px]"></div>
</div>

<style>
	.checkbox_list label {
		display: flex;
		font-weight: 400;
	}
</style>
