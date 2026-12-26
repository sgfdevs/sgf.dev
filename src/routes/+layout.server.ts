import { CMS_URL, SEARCH_INDEXING_ENABLED } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { getSiteSettings, handleContentError } from '#lib/server/api/content.ts';
import { imageSource } from '#lib/server/media.ts';
import { navigation } from '#lib/server/navigation.ts';
import type { LayoutServerLoad } from './$types';

export const load = (async ({ url }) => {
	const result = await getSiteSettings().catch(handleContentError);
	if (result.status !== 200 || !result.data)
		error(503, 'Site settings are temporarily unavailable');

	const settings = result.data;
	return {
		pageUrl: url.origin + url.pathname,
		searchIndexingEnabled: SEARCH_INDEXING_ENABLED,
		homeUrl: settings.homeUrl,
		siteName: settings.siteName,
		navigation: navigation(settings, CMS_URL),
		titleTemplate: settings.titleTemplate,
		defaultDescription: settings.defaultMetaDescription,
		defaultSocialImage: imageSource(settings.defaultSocialImage?.[0], CMS_URL)?.src
	};
}) satisfies LayoutServerLoad;
