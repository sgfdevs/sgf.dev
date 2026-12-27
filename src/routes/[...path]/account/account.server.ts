import { error, type RequestEvent } from '@sveltejs/kit';
import { accountClient, hasMemberCookie } from '#lib/server/api/account.ts';
import { getSiteSettings, handleContentError } from '#lib/server/api/content.ts';
import type { IApiContentRouteModel } from '#lib/server/api/generated/delivery.ts';
import { validLink } from '#lib/server/navigation.ts';
import type { accountLinks } from '#lib/server/pages/account-links.ts';
import type { AccountKind } from './validation.ts';

export async function siteSettings() {
	const result = await getSiteSettings().catch(handleContentError);
	if (result.status !== 200 || !result.data) {
		error(503, 'Site settings are temporarily unavailable');
	}
	return result.data;
}

export function accountUnavailable(): never {
	error(503, 'Accounts are temporarily unavailable');
}

type AccountEvent = Pick<RequestEvent, 'cookies' | 'url'>;

export async function readAccount(event: AccountEvent) {
	const session = await memberSession(event);
	const form = event.url.searchParams.get('form');
	const message = readAccountMessage(event, form);
	let requestToken = session?.requestToken ?? null;
	if (!session && form !== null && message !== 'recovered') {
		requestToken = await formToken(event);
	}

	if (message) {
		event.cookies.delete(messageCookie, { path: '/', secure: event.url.protocol === 'https:' });
	}
	return { name: session?.name ?? null, requestToken, message };
}

async function memberSession(event: AccountEvent) {
	if (!hasMemberCookie(event.cookies)) {
		return null;
	}

	const { status, data } = await accountClient(event)
		.getApiAccountSession()
		.catch(accountUnavailable);
	if (status !== 200 || !data || typeof data !== 'object' || Array.isArray(data)) {
		accountUnavailable();
	}
	if (data.name == null) {
		return null;
	}
	if (
		typeof data.name !== 'string' ||
		typeof data.requestToken !== 'string' ||
		!data.requestToken
	) {
		accountUnavailable();
	}
	return { name: data.name, requestToken: data.requestToken };
}

async function formToken(event: AccountEvent) {
	const { status, data } = await accountClient(event)
		.getApiAccountAntiforgery()
		.catch(accountUnavailable);
	if (status !== 200 || typeof data?.requestToken !== 'string' || !data.requestToken) {
		accountUnavailable();
	}
	return data.requestToken;
}

export function codeOfConductLink(route: IApiContentRouteModel | undefined) {
	if (typeof route?.path !== 'string' || !route.path.startsWith('/')) {
		return;
	}
	const href = route.path + (route.queryString ?? '');
	if (validLink(href)) {
		return href;
	}
}

type AccountLinks = Awaited<ReturnType<typeof accountLinks>>;

export function isAccountPage(links: AccountLinks, kind: AccountKind, path: string) {
	return links[kind]?.split('?')[0] === path;
}

export function destination(kind: AccountKind, links: AccountLinks, homeUrl: string) {
	switch (kind) {
		case 'login':
			return homeUrl;
		case 'register':
			return links.profile;
		case 'forgottenPassword':
			return links.forgottenPassword;
		case 'resetPassword':
			return links.login;
	}
}

const messageCookie = 'sgf-account-message';

export function setAccountMessage(
	{ cookies, url }: Pick<RequestEvent, 'cookies' | 'url'>,
	message: 'recovered' | 'reset'
) {
	cookies.set(messageCookie, message, {
		path: '/',
		maxAge: 60,
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:'
	});
}

function readAccountMessage({ cookies }: AccountEvent, form: string | null) {
	const message = cookies.get(messageCookie);
	const recovered = message === 'recovered' && form === 'forgottenPassword';
	const reset = message === 'reset' && form === 'login';
	if (recovered || reset) {
		return message;
	}
}
