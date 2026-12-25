import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { getSiteSettings, handleContentError } from '#lib/server/api/content.ts';
import { imageSource } from '#lib/server/media.ts';
import { navigation } from '#lib/server/navigation.ts';
import type { LayoutServerLoad } from './$types';

export const load = (async () => {
	const result = await getSiteSettings().catch(handleContentError);
	if (result.status !== 200) error(503, 'Site settings are temporarily unavailable');

	const settings = result.data;
	return {
		siteName: settings.siteName,
		navigation: navigation(settings, CMS_URL),
		titleTemplate: settings.titleTemplate?.trim(),
		defaultDescription: settings.defaultMetaDescription?.trim(),
		defaultSocialImage: imageSource(settings.defaultSocialImage?.[0], CMS_URL)?.src
	};
}) satisfies LayoutServerLoad;
