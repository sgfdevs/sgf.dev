import { error } from '@sveltejs/kit';
import type { IApiContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { imageSource } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { companiesInOrder } from './companies.ts';

export type SponsorsData = ReturnType<typeof sponsorCards>;

export function sponsorCards(items: IApiContentModelOutput[], cmsOrigin: string) {
	const sponsors = [];
	for (const item of companiesInOrder(items)) {
		if (!item.properties?.isSponsor) {
			continue;
		}
		const { name, route, properties } = item;
		const href = route.path && route.path + (route.queryString ?? '');
		if (!name || !href?.startsWith('/') || !validLink(href)) {
			error(502, 'Invalid CMS response');
		}

		const website = properties.websiteUrl;
		sponsors.push({
			name,
			href,
			image: imageSource(properties.image?.[0], cmsOrigin)?.src,
			founding: properties.isFoundingSponsor,
			website:
				website && validLink(website)
					? {
							href: website,
							label: website.replaceAll('https://', '').replaceAll('/', '').replaceAll('www.', '')
						}
					: null
		});
	}
	return sponsors;
}
