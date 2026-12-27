import { CMS_URL } from '$app/env/private';
import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { getDefaultAPI } from './generated/members.ts';

const memberCookie = '.AspNetCore.Identity.Application';
const accountPath = /^\/api\/account\/[\w-]+(?:\/[\w-]+)*\/?(?:\?[^#]*)?$/;

export function hasMemberCookie(cookies: Cookies) {
	return Boolean(cookies.get(memberCookie));
}

function isMemberCookie(name: string) {
	return name === memberCookie || /^\.AspNetCore\.Identity\.ApplicationC[1-9]\d*$/.test(name);
}

function isAccountCookie(name: string) {
	return isMemberCookie(name) || /^\.AspNetCore\.Antiforgery\.[A-Za-z0-9_-]{11}$/.test(name);
}

function accountHeaders(cookies: Cookies, options: RequestInit) {
	const headers = new Headers();
	if (options.method === 'POST') {
		const supplied = new Headers(options.headers);
		for (const name of ['Content-Type', 'RequestVerificationToken']) {
			const value = supplied.get(name);
			if (value) {
				headers.set(name, value);
			}
		}
	}

	const cookie = cookies
		.getAll()
		.filter(({ name }) => isAccountCookie(name))
		.map(({ name, value }) => `${name}=${encodeURIComponent(value)}`)
		.join('; ');
	if (cookie) {
		headers.set('Cookie', cookie);
	}
	return headers;
}

function hasCompleteIdentity(issued: Map<string, ReturnType<Cookies['parse']>>) {
	const identity = issued.get(memberCookie)?.value;
	if (!identity) {
		return false;
	}
	if (!identity.startsWith('chunks-')) {
		return true;
	}
	const chunks = /^chunks-([1-9]\d*)$/.exec(identity);
	if (!chunks) {
		return false;
	}

	const count = Number(chunks[1]);
	if (count > issued.size) {
		return false;
	}
	for (let i = 1; i <= count; i++) {
		if (!issued.get(`${memberCookie}C${i}`)?.value) {
			return false;
		}
	}
	return true;
}

function relayCookies(cookies: Cookies, url: URL, path: string, response: Response) {
	const issued = new Map<string, ReturnType<Cookies['parse']>>();
	for (const header of response.headers.getSetCookie()) {
		const cookie = cookies.parse(header);
		const { name, expires, maxAge } = cookie;
		if (!isAccountCookie(name) || cookie.value === undefined) {
			continue;
		}

		const expired = maxAge !== undefined ? maxAge <= 0 : expires && expires.getTime() <= Date.now();
		if (expired) {
			cookie.value = '';
			cookie.maxAge = 0;
		}
		issued.set(name, cookie);
	}

	const signIn = path === '/api/account/login' || path === '/api/account/register';
	if (response.status === 204 && signIn && !hasCompleteIdentity(issued)) {
		throw new Error('Missing account identity');
	}

	if (response.status === 204 && path === '/api/account/logout') {
		const incoming = cookies.getAll().map(({ name }) => name);
		const names = new Set([memberCookie, ...incoming, ...issued.keys()]);
		for (const name of names) {
			if (isMemberCookie(name)) {
				issued.set(name, { ...issued.get(name), name, value: '', maxAge: 0 });
			}
		}
	}

	const localHttp =
		url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
	for (const { name, value, expires, maxAge, sameSite, secure } of issued.values()) {
		cookies.set(name, value ?? '', {
			path: '/',
			httpOnly: true,
			secure: secure || !localHttp,
			sameSite: sameSite === 'strict' ? 'strict' : 'lax',
			expires,
			maxAge
		});
	}
}

type AccountEvent = Pick<RequestEvent, 'cookies' | 'url'>;

export function accountClient(event: AccountEvent) {
	return getDefaultAPI(accountFetch(event));
}

export function accountFetch({ cookies, url }: AccountEvent): typeof fetch {
	return async (path, options = {}) => {
		if (typeof path !== 'string' || !accountPath.test(path)) {
			throw new Error('Expected an account API path');
		}

		const timeout = AbortSignal.timeout(10_000);
		const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
		try {
			const response = await globalThis.fetch(`${CMS_URL}${path}`, {
				method: options.method,
				body: options.body,
				headers: accountHeaders(cookies, options),
				cache: 'no-store',
				redirect: 'manual',
				signal
			});
			relayCookies(cookies, url, path, response);

			const { status } = response;
			if (status === 200 && !response.body) {
				throw new Error('Expected an account response body');
			}

			const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
			const validation = status === 400 && type === 'application/problem+json';
			if (!response.body || (!response.ok && !validation)) {
				await response.body?.cancel();
				return new Response(null, { status });
			}
			if (!validation && type !== 'application/json') {
				await response.body.cancel();
				throw new Error('Expected a JSON account response');
			}

			// Orval exposes response headers and JSON parse errors can include part of the body.
			return Response.json(await response.json(), { status, headers: { 'content-type': type } });
		} catch {
			throw new Error('Account request failed');
		}
	};
}
