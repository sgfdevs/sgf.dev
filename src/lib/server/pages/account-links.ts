import { getCollection } from '#lib/server/api/content.ts';
import type { IApiContentResponseModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';

const accountTypes = [
	'login',
	'register',
	'profile',
	'forgottenPassword',
	'resetPassword'
] as const satisfies readonly IApiContentResponseModelOutput['contentType'][];

export async function accountLinks(homeId: string) {
	const pages = await getCollection({
		fetch: `children:${homeId}`,
		filter: [`contentType:${accountTypes.join(',')}`],
		fields: 'route'
	});

	const links: Partial<Record<(typeof accountTypes)[number], string>> = {};
	for (const type of accountTypes) {
		const matches = pages.filter(
			(page) => page.contentType === type && page.route.startItem.id === homeId
		);
		if (matches.length !== 1) {
			continue;
		}

		const { path, queryString } = matches[0].route;
		if (!path || path.includes('//') || URL.parse(path, 'https://localhost')?.pathname !== path) {
			continue;
		}
		if (queryString && !queryString.startsWith('?')) {
			continue;
		}
		links[type] = path + (queryString ?? '');
	}
	return links;
}
