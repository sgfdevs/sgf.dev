import type { IApiContentRouteModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { validLink } from '#lib/server/navigation.ts';

export function profileRoute(path: string) {
	const decoded = path.replace(/%[\da-f]{2}/gi, (escape) => {
		const char = String.fromCharCode(parseInt(escape.slice(1), 16));
		return /[a-zA-Z0-9]/.test(char) ? char : escape;
	});
	if (decoded.includes('%')) {
		return;
	}
	const match = decoded.match(/^(\/(?:[^/]+\/)+)([a-zA-Z0-9]+)\/$/);
	if (match) {
		return { parent: match[1], username: match[2] };
	}
}

export function profileHref(
	route: IApiContentRouteModelOutput | undefined,
	username?: string | null,
	casing: 'preserve' | 'lowercase' = 'preserve'
) {
	if (!route?.path || !username) {
		return;
	}
	const root = route.path.replace(/\/?$/, '/');
	const path = root + username;
	const parsed = profileRoute(path + '/');
	if (parsed?.parent !== root || parsed.username !== username) {
		return;
	}
	if (URL.parse(path, 'https://localhost')?.pathname !== path) {
		return;
	}

	const query = route.queryString ?? '';
	if (query && !query.startsWith('?')) {
		return;
	}
	const href = root + (casing === 'lowercase' ? username.toLowerCase() : username) + query;
	if (validLink(href)) {
		return href;
	}
}

export function profileWebsite(value: string | null) {
	if (!value?.trim()) {
		return;
	}
	const hostWithPort = /^[\w.-]+\.[\w-]+:\d+(?:[/?#]|$)/.test(value);
	const href = hostWithPort || !URL.canParse(value) ? `https://${value}` : value;
	const url = URL.parse(href);
	if (
		!url ||
		!/^https?:$/i.test(url.protocol) ||
		url.username ||
		url.password ||
		!validLink(href)
	) {
		return;
	}

	const label = value
		.replace('http://', '')
		.replace('https://', '')
		.replace('www.', '')
		.toLowerCase()
		.split('/')[0];
	return { href, label };
}
