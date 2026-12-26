import { validLink } from '#lib/server/navigation.ts';

export function profileRoute(path: string) {
	const match = path.match(/^(\/(?:[^/]+\/)+)([a-zA-Z0-9]+)\/$/);
	if (match) return { parent: match[1], username: match[2] };
}

export function profileWebsite(value: string | null) {
	if (!value?.trim()) return;
	const href = URL.canParse(value) ? value : `https://${value}`;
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
