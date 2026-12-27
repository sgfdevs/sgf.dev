import { CMS_URL, SEARCH_INDEXING_ENABLED } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { getSiteSettings, handleContentError } from '#lib/server/api/content.ts';
import { imageSource } from '#lib/server/media.ts';
import { navigation, validLink } from '#lib/server/navigation.ts';
import type { LayoutServerLoad } from './$types';

export const load = (async ({ url }) => {
	const result = await getSiteSettings().catch(handleContentError);
	if (result.status !== 200 || !result.data) {
		error(503, 'Site settings are temporarily unavailable');
	}

	const settings = result.data;
	const sponsorship = settings.sponsorshipPage?.route;
	const sponsorshipUrl = sponsorship?.path && sponsorship.path + (sponsorship.queryString ?? '');
	return {
		pageUrl: url.origin + url.pathname,
		searchIndexingEnabled: SEARCH_INDEXING_ENABLED,
		homeId: settings.homeId,
		homeUrl: settings.homeUrl,
		sponsorshipUrl:
			sponsorshipUrl?.startsWith('/') && validLink(sponsorshipUrl) ? sponsorshipUrl : null,
		hostGroupId: settings.hostGroup?.[0]?.id,
		siteName: settings.siteName,
		newsletterHeading: settings.newsletterHeading,
		newsletterDescription: settings.newsletterDescription,
		navigation: navigation(settings, CMS_URL),
		titleTemplate: settings.titleTemplate,
		defaultDescription: settings.defaultMetaDescription,
		defaultSocialImage: imageSource(settings.defaultSocialImage?.[0], CMS_URL)?.src
	};
}) satisfies LayoutServerLoad;
