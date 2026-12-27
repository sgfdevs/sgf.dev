import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { getContent, handleContentError } from '#lib/server/api/content.ts';
import type { LeadershipContentPropertiesModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { leadershipMembers } from '#lib/server/pages/leadership.ts';

export async function loadLeadership(
	properties: LeadershipContentPropertiesModelOutput,
	homeId: string
) {
	let profileRoot;
	if (properties?.officers?.length || properties?.boardOfDirectors?.length) {
		const profiles = await getContent({
			fetch: `descendants:${homeId}`,
			filter: ['contentType:memberProfile'],
			sort: ['sortOrder:asc'],
			fields: 'route',
			take: 1
		}).catch(handleContentError);
		if (profiles.status !== 200) {
			error(503, 'Content is temporarily unavailable');
		}
		profileRoot = profiles.data.items[0]?.route;
	}

	return leadershipMembers(properties, profileRoot, CMS_URL);
}
