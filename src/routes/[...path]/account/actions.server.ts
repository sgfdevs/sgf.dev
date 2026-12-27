import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { accountClient } from '#lib/server/api/account.ts';
import type { ValidationProblemDetailsErrors } from '#lib/server/api/generated/members.ts';
import { accountLinks } from '#lib/server/pages/account-links.ts';
import {
	accountUnavailable,
	destination,
	isAccountPage,
	setAccountMessage,
	siteSettings
} from './account.server.ts';
import { fields, type AccountKind } from './validation.ts';

type PostEvent = Pick<RequestEvent, 'cookies' | 'url' | 'request' | 'locals'>;

function value(form: FormData, name: string) {
	const field = form.get(name);
	return typeof field === 'string' ? field : '';
}

async function accountPost(event: PostEvent, kind: AccountKind | 'logout') {
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) {
		error(403);
	}

	const form = await request.formData().catch(() => error(400));
	const token = value(form, '__RequestVerificationToken');
	if (!/^[A-Za-z0-9_-]+$/.test(token) || form.getAll('__RequestVerificationToken').length !== 1) {
		error(400);
	}

	const { homeId, homeUrl } = await siteSettings();
	let target = homeUrl;
	if (kind !== 'logout') {
		const links = await accountLinks(homeId);
		if (!isAccountPage(links, kind, url.pathname)) {
			error(404);
		}
		const next = destination(kind, links, homeUrl);
		if (!next) {
			accountUnavailable();
		}
		target = next;
	}

	return {
		form,
		target,
		client: accountClient(event),
		headers: { RequestVerificationToken: token }
	};
}

function sendForm(
	kind: AccountKind,
	{ form, client, headers }: Awaited<ReturnType<typeof accountPost>>
) {
	switch (kind) {
		case 'login':
			return client.postApiAccountLogin(
				{
					username: value(form, 'Username'),
					password: value(form, 'Password')
				},
				{ headers }
			);
		case 'register':
			return client.postApiAccountRegister(
				{
					firstName: value(form, 'FirstName'),
					lastName: value(form, 'LastName'),
					email: value(form, 'Email'),
					username: value(form, 'Username'),
					password: value(form, 'Password'),
					challengeQuestion: value(form, 'ChallengeQuestion')
				},
				{ headers }
			);
		case 'forgottenPassword':
			return client.postApiAccountForgotPassword({ email: value(form, 'Email') }, { headers });
		case 'resetPassword':
			return client.postApiAccountResetPassword(
				{
					memberId: value(form, 'MemberId'),
					token: value(form, 'Token'),
					password: value(form, 'Password'),
					confirmPassword: value(form, 'ConfirmPassword')
				},
				{ headers }
			);
	}
}

const retainedFields = new Set(['FirstName', 'LastName', 'Email', 'Username', 'ChallengeQuestion']);

function validationFailure(
	kind: AccountKind,
	form: FormData,
	problems: ValidationProblemDetailsErrors
) {
	const errors: ValidationProblemDetailsErrors = {};
	const values: Record<string, string> = {};
	for (const name of ['', ...fields[kind]]) {
		const camelName = name.slice(0, 1).toLowerCase() + name.slice(1);
		const messages = problems[name] ?? problems[camelName];
		if (
			Array.isArray(messages) &&
			messages.length &&
			messages.every((message) => typeof message === 'string')
		) {
			errors[name] = messages;
		}
		if (retainedFields.has(name)) {
			values[name] = value(form, name);
		}
	}
	if (!Object.keys(errors).length) {
		error(400);
	}
	return fail(400, { kind, errors, values });
}

function accountError(status: number): never {
	if (status >= 400 && status < 600) {
		error(status);
	}
	error(502);
}

export async function submitAccount(event: PostEvent, kind: AccountKind) {
	const post = await accountPost(event, kind);
	const result = await sendForm(kind, post).catch(accountUnavailable);
	if (result.status === 400 && result.data?.errors) {
		event.locals.submittedRequestToken = post.headers.RequestVerificationToken;
		return validationFailure(kind, post.form, result.data.errors);
	}
	if (result.status !== 204) {
		accountError(result.status);
	}

	if (kind === 'forgottenPassword') {
		setAccountMessage(event, 'recovered');
	} else if (kind === 'resetPassword') {
		setAccountMessage(event, 'reset');
	}
	redirect(303, post.target);
}

export async function logout(event: PostEvent) {
	const { client, headers, target } = await accountPost(event, 'logout');
	const { status } = await client.postApiAccountLogout({ headers }).catch(accountUnavailable);
	if (status !== 204) {
		accountError(status);
	}
	redirect(303, target);
}
