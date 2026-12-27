import { CMS_URL } from '$app/env/private';
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { accountClient } from '#lib/server/api/account.ts';
import type {
	AccountProfile,
	ProfileOption,
	ProfileUpdateRequest,
	ValidationProblemDetailsErrors
} from '#lib/server/api/generated/members.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { accountUnavailable } from './account.server.ts';
import { accountError, accountPost, type PostEvent } from './actions.server.ts';

function isGuid(value: unknown): value is string {
	return typeof value === 'string' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
}

function isSelection(values: unknown): values is string[] {
	return Array.isArray(values) && values.every(isGuid);
}

function profileOptions(items: ProfileOption[]) {
	if (!Array.isArray(items)) {
		error(502, 'Invalid CMS response');
	}
	return items.map((item) => {
		if (!isGuid(item?.key) || typeof item.label !== 'string') {
			error(502, 'Invalid CMS response');
		}
		return { key: item.key, label: item.label };
	});
}

function optionalText(value: string | null | undefined) {
	if (value != null && typeof value !== 'string') {
		error(502, 'Invalid CMS response');
	}
	return value;
}

export async function loadProfile(event: RequestEvent): Promise<AccountProfile | null> {
	const result = await accountClient(event)
		.getApiAccountProfile()
		.catch(() => {
			error(503, 'Content is temporarily unavailable');
		});
	if ([401, 403].includes(result.status)) {
		return null;
	}
	if (result.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}

	const profile = result.data;
	if (
		typeof profile?.email !== 'string' ||
		!isSelection(profile.skills) ||
		!isSelection(profile.groups)
	) {
		error(502, 'Invalid CMS response');
	}
	const availability = [profile.availableForHire, profile.availableForContractWork];
	if (availability.some((value) => value !== undefined && typeof value !== 'boolean')) {
		error(502, 'Invalid CMS response');
	}

	return {
		email: profile.email,
		firstName: optionalText(profile.firstName),
		lastName: optionalText(profile.lastName),
		jobTitle: optionalText(profile.jobTitle),
		image: mediaUrl(optionalText(profile.image), CMS_URL),
		aboutText: optionalText(profile.aboutText),
		skillOptions: profileOptions(profile.skillOptions),
		skills: profile.skills,
		groupOptions: profileOptions(profile.groupOptions),
		groups: profile.groups,
		city: optionalText(profile.city),
		state: optionalText(profile.state),
		availableForHire: profile.availableForHire,
		availableForContractWork: profile.availableForContractWork,
		twitterUrl: optionalText(profile.twitterUrl),
		twitchUrl: optionalText(profile.twitchUrl),
		facebookUrl: optionalText(profile.facebookUrl),
		instagramUrl: optionalText(profile.instagramUrl),
		linkedInUrl: optionalText(profile.linkedInUrl),
		meetupUrl: optionalText(profile.meetupUrl),
		websiteUrl: optionalText(profile.websiteUrl),
		youTubeUrl: optionalText(profile.youTubeUrl)
	};
}

const profileMessages: Record<string, string[]> = {
	Email: [
		'The Email field is not a valid e-mail address.',
		'A member with that email already exists.'
	],
	Skills: ['Select valid skills.'],
	Groups: ['Select valid groups.']
};

function profileErrors(update: ProfileUpdateRequest, validation: ValidationProblemDetailsErrors) {
	const errors: Record<string, string[]> = {};
	for (const [key, value] of Object.entries(update)) {
		const field = key[0].toUpperCase() + key.slice(1);
		const messages = validation[field] ?? validation[key];
		if (!Array.isArray(messages) || !messages.length) {
			continue;
		}

		const input = field.replace(/^Original/, '');
		if (field === 'Email' && !update.email.trim()) {
			errors[input] = ['The Email field is required.'];
		} else if (field === 'ImageToken') {
			errors[input] = ['Upload your profile image again.'];
		} else if (field !== 'AboutText' && typeof value === 'string' && value.length > 255) {
			errors[input] = ['Use 255 characters or fewer.'];
		} else {
			const message = profileMessages[input]?.find((message) => messages.includes(message));
			errors[input] = [message ?? 'The submitted value is invalid.'];
		}
	}
	if (Array.isArray(validation['']) && validation[''].length) {
		const nameError = 'The full name cannot exceed 255 characters.';
		errors[''] = [
			validation[''].includes(nameError) ? nameError : 'Unable to update your profile.'
		];
	}
	if (!Object.keys(errors).length) {
		error(400);
	}
	return errors;
}

function readProfileUpdate(form: FormData): ProfileUpdateRequest {
	const selection = (name: string) => {
		const keys = form.getAll(name);
		if (!isSelection(keys)) {
			error(400);
		}
		return keys;
	};

	const text = (name: string) => {
		const value = form.get(name);
		return typeof value === 'string' && value !== '' ? value : null;
	};

	return {
		email: text('email') ?? '',
		firstName: text('FirstName'),
		lastName: text('LastName'),
		jobTitle: text('JobTitle'),
		imageToken: text('ImageToken'),
		aboutText: text('AboutText'),
		originalSkills: selection('originalSkills'),
		originalGroups: selection('originalGroups'),
		skills: selection('skill'),
		groups: selection('group'),
		city: text('City'),
		state: text('State'),
		availableForHire: form.get('AvailableForHire') === 'true',
		availableForContractWork: form.get('AvailableForContractWork') === 'true',
		twitterUrl: text('TwitterUrl'),
		twitchUrl: text('TwitchUrl'),
		facebookUrl: text('FacebookUrl'),
		instagramUrl: text('InstagramUrl'),
		linkedInUrl: text('LinkedInUrl'),
		meetupUrl: text('MeetupUrl'),
		websiteUrl: text('WebsiteUrl'),
		youTubeUrl: text('YouTubeUrl')
	};
}

export async function saveProfile(event: PostEvent) {
	const { form, headers, client, target } = await accountPost(event, 'profile');
	const update = readProfileUpdate(form);
	const result = await client.postApiAccountProfile(update, { headers }).catch(accountUnavailable);
	if (result.status === 400 && result.data?.errors) {
		const errors = profileErrors(update, result.data.errors);
		return fail(400, { kind: 'profile' as const, errors });
	}
	if (result.status !== 204) {
		accountError(result.status);
	}

	redirect(303, target);
}
