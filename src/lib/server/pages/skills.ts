import type {
	IApiContentModelOutput,
	IApiContentRouteModelOutput
} from '#lib/server/api/generated/delivery.schemas.ts';
import { validLink } from '#lib/server/navigation.ts';

export function skillHref(segment?: string | null, directory?: IApiContentRouteModelOutput) {
	if (!segment || !directory?.path) {
		return;
	}
	const query = new URLSearchParams(directory.queryString ?? '');
	query.set('skill', segment);
	const href = `${directory.path}?${query}`;
	if (validLink(href)) {
		return href;
	}
}

export function skills(
	tags?: IApiContentModelOutput[] | null,
	directory?: IApiContentRouteModelOutput
) {
	return tags
		?.filter((tag) => tag.contentType === 'tag')
		.map((tag) => {
			const segment = tag.route.path?.split('/').filter(Boolean).at(-1);
			return {
				name: tag.properties?.displayName || tag.name,
				href: skillHref(segment && decodeURIComponent(segment), directory)
			};
		});
}
