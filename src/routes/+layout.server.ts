import { dev } from '$app/env';
import { ORIGIN, SEARCH_INDEXING_ENABLED } from '$app/env/private';
import { siteSettings } from '#lib/server/api/content.ts';
import { imageSource } from '#lib/server/media.ts';
import { navigation, validLink } from '#lib/server/navigation.ts';
import { accountLinks } from '#lib/server/pages/account-links.ts';
import type { LayoutServerLoad } from './$types';

export const load = (async (event) => {
	event.setHeaders({ 'referrer-policy': 'strict-origin' });

	const { url } = event;
	const settings = await siteSettings();
	const links = await accountLinks(settings.homeId);

	const sponsorship = settings.sponsorshipPage?.route;
	const sponsorshipUrl = sponsorship?.path && sponsorship.path + (sponsorship.queryString ?? '');
	return {
		pageUrl: url.origin + url.pathname,
		analyticsOrigin:
			!dev && ORIGIN === 'https://www.sgf.dev' && url.origin === ORIGIN ? ORIGIN : null,
		accountLinks: links,
		searchIndexingEnabled: SEARCH_INDEXING_ENABLED,
		homeId: settings.homeId,
		homeUrl: settings.homeUrl,
		sponsorshipUrl:
			sponsorshipUrl?.startsWith('/') && validLink(sponsorshipUrl) ? sponsorshipUrl : null,
		hostGroupId: settings.hostGroup?.[0]?.id,
		siteName: settings.siteName,
		newsletterHeading: settings.newsletterHeading,
		newsletterDescription: settings.newsletterDescription,
		navigation: navigation(settings),
		titleTemplate: settings.titleTemplate,
		defaultDescription: settings.defaultMetaDescription,
		defaultSocialImage: imageSource(settings.defaultSocialImage?.[0])?.src
	};
}) satisfies LayoutServerLoad;
