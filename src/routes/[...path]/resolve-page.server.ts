import { error } from '@sveltejs/kit';
import { getPageByPath, handleContentError } from '#lib/server/api/content.ts';

export type ResolvedPage = NonNullable<Awaited<ReturnType<typeof resolvePage>>>;

export async function resolvePage(homeId: string, path: string) {
	const result = await getPageByPath(homeId, path, {
		expand: 'properties[skillTags]'
	}).catch(handleContentError);

	if (result.status === 404) {
		return null;
	}
	if ([401, 403].includes(result.status)) {
		error(404);
	}
	if (result.status !== 200) {
		error(503, 'Content is temporarily unavailable');
	}

	const page = result.data;
	if (page.route.path !== path) {
		error(404);
	}

	return page;
}
