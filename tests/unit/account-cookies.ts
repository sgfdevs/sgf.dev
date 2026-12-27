import type { Cookies } from '@sveltejs/kit';
import { parseSetCookie, type SerializeOptions } from 'cookie';

export function cookieJar(initial: Record<string, string> = {}) {
	const values = new Map(Object.entries(initial));
	const issued: Record<string, SerializeOptions & { value: string }> = {};
	const cookies: Cookies = {
		get: (name) => values.get(name),
		getAll: () => Array.from(values, ([name, value]) => ({ name, value })),
		parse: parseSetCookie,
		serialize() {
			throw new Error('Unexpected cookie serialization');
		},
		set(name, value, options) {
			issued[name] = { value, ...options };
			if (options?.maxAge === 0) {
				values.delete(name);
			} else {
				values.set(name, value);
			}
		},
		delete(name, options) {
			cookies.set(name, '', { ...options, maxAge: 0 });
		}
	};
	return { cookies, issued };
}
