import type {
	IApiContentModel,
	IApiContentRouteModel
} from '#lib/server/api/generated/delivery.ts';
import { validLink } from '#lib/server/navigation.ts';

export function skills(tags?: IApiContentModel[] | null, directory?: IApiContentRouteModel) {
	return tags
		?.filter((tag) => tag.contentType === 'tag')
		.map((tag) => {
			const segment = tag.route.path?.split('/').filter(Boolean).at(-1);
			const query = new URLSearchParams(directory?.queryString ?? '');
			if (segment) query.set('skill', decodeURIComponent(segment));
			const href = directory?.path && segment ? `${directory.path}?${query}` : undefined;
			return {
				name: tag.properties?.displayName || tag.name,
				href: href && validLink(href) ? href : undefined
			};
		});
}
