import { CMS_URL, SEARCH_INDEXING_ENABLED } from '$app/env/private';
import { imageSource } from '#lib/server/media.ts';
import { navigation, validLink } from '#lib/server/navigation.ts';
import { accountLinks } from '#lib/server/pages/account-links.ts';
import { memberSession, siteSettings } from './[...path]/account/account.server.ts';
import type { LayoutServerLoad } from './$types';

export const load = (async (event) => {
	const { url } = event;
	const settings = await siteSettings();
	const [links, session] = await Promise.all([accountLinks(settings.homeId), memberSession(event)]);

	const sponsorship = settings.sponsorshipPage?.route;
	const sponsorshipUrl = sponsorship?.path && sponsorship.path + (sponsorship.queryString ?? '');
	return {
		pageUrl: url.origin + url.pathname,
		accountLinks: links,
		memberName: session?.name ?? null,
		requestToken: session?.requestToken ?? null,
		searchIndexingEnabled: SEARCH_INDEXING_ENABLED,
		homeId: settings.homeId,
		homeUrl: settings.homeUrl,
		sponsorshipUrl:
			sponsorshipUrl?.startsWith('/') && validLink(sponsorshipUrl) ? sponsorshipUrl : null,
		hostGroupId: settings.hostGroup?.[0]?.id,
		siteName: settings.siteName,
		navigation: navigation(settings, CMS_URL),
		titleTemplate: settings.titleTemplate,
		defaultDescription: settings.defaultMetaDescription,
		defaultSocialImage: imageSource(settings.defaultSocialImage?.[0], CMS_URL)?.src
	};
}) satisfies LayoutServerLoad;
