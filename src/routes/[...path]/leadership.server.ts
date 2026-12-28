import type { LeadershipContentPropertiesModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { leadershipMembers } from '#lib/server/pages/leadership.ts';
import { loadProfileRoot } from '#lib/server/pages/profile.ts';

export async function loadLeadership(
	properties: LeadershipContentPropertiesModelOutput,
	homeId: string
) {
	let profileRoot;
	if (properties?.officers?.length || properties?.boardOfDirectors?.length) {
		profileRoot = await loadProfileRoot(homeId);
	}

	return leadershipMembers(properties, profileRoot);
}
