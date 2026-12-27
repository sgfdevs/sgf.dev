import { CMS_URL } from '$app/env/private';
import { getCollection } from '#lib/server/api/content.ts';
import { devNight } from '#lib/server/pages/dev-night.ts';
import { featuredMembers } from '#lib/server/pages/directory.ts';
import { sponsorCards } from '#lib/server/pages/sponsors.ts';

export async function loadHome(homeId: string, hostGroupId?: string) {
	const homeItems = await getCollection({
		fetch: `descendants:${homeId}`,
		filter: ['contentType:event,memberProfile,companies,company,directory'],
		fields: 'properties[date,image,isSponsor,isFoundingSponsor,websiteUrl]'
	});
	const [event, featured] = await Promise.all([
		devNight(homeItems, hostGroupId),
		featuredMembers(homeItems)
	]);
	return {
		devNight: event,
		featured,
		sponsors: sponsorCards(homeItems, CMS_URL)
	};
}
