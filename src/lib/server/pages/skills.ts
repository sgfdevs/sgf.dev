import type {
	IApiContentModel,
	IApiContentRouteModel
} from '#lib/server/api/generated/delivery.ts';
import { validLink } from '#lib/server/navigation.ts';

export function skillHref(segment?: string | null, directory?: IApiContentRouteModel) {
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

export function skills(tags?: IApiContentModel[] | null, directory?: IApiContentRouteModel) {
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
