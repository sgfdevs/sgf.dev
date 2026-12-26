import { validLink } from '#lib/server/navigation.ts';

export function profileRoute(path: string) {
	const decoded = path.replace(/%[\da-f]{2}/gi, (escape) => {
		const char = String.fromCharCode(parseInt(escape.slice(1), 16));
		return /[a-zA-Z0-9]/.test(char) ? char : escape;
	});
	if (decoded.includes('%')) return;
	const match = decoded.match(/^(\/(?:[^/]+\/)+)([a-zA-Z0-9]+)\/$/);
	if (match) return { parent: match[1], username: match[2] };
}

export function profileWebsite(value: string | null) {
	if (!value?.trim()) return;
	const hostWithPort = /^[\w.-]+\.[\w-]+:\d+(?:[/?#]|$)/.test(value);
	const href = hostWithPort || !URL.canParse(value) ? `https://${value}` : value;
	const url = URL.parse(href);
	if (!url || !/^https?:$/i.test(url.protocol) || url.username || url.password || !validLink(href))
		return;

	const label = value
		.replace('http://', '')
		.replace('https://', '')
		.replace('www.', '')
		.toLowerCase()
		.split('/')[0];
	return { href, label };
}
