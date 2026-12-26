import { CMS_URL } from '$app/env/private';
import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { getDefaultAPI } from './generated/members.ts';

const memberCookie = '.AspNetCore.Identity.Application';
const accountPath = /^\/api\/account\/[\w-]+(?:\/[\w-]+)*\/?(?:\?[^#]*)?$/;

export function hasMemberCookie(cookies: Cookies) {
	return Boolean(cookies.get(memberCookie));
}

function isAccountCookie(name: string) {
	return (
		name === memberCookie ||
		/^\.AspNetCore\.Identity\.ApplicationC[1-9]\d*$/.test(name) ||
		/^\.AspNetCore\.Antiforgery\.[A-Za-z0-9_-]{11}$/.test(name)
	);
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

function relayCookies(cookies: Cookies, url: URL, headers: Headers) {
	const localHttp =
		url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);

	for (const header of headers.getSetCookie()) {
		const { name, value, expires, maxAge, sameSite, secure } = cookies.parse(header);
		if (!isAccountCookie(name) || value === undefined) {
			continue;
		}

		const expired = maxAge !== undefined ? maxAge <= 0 : expires && expires.getTime() <= Date.now();
		cookies.set(name, value, {
			path: '/',
			httpOnly: true,
			secure: secure || !localHttp,
			sameSite: sameSite === 'strict' ? 'strict' : 'lax',
			expires,
			maxAge: expired ? 0 : maxAge
		});
	}
}

export function accountClient({ cookies, url }: Pick<RequestEvent, 'cookies' | 'url'>) {
	const request: typeof fetch = async (path, options = {}) => {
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
			relayCookies(cookies, url, response.headers);

			const { status } = response;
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
	return getDefaultAPI(request);
}
