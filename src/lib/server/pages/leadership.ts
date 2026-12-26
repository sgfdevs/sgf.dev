import type {
	LeadershipContentPropertiesModel,
	PublicMember
} from '#lib/server/api/generated/delivery.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { sanitizeContent } from '#lib/server/page-blocks.ts';

export type LeadershipData = ReturnType<typeof leadershipMembers>;

export function leadershipMembers(
	properties: LeadershipContentPropertiesModel | null | undefined,
	profileRoot: string | null | undefined,
	cmsOrigin: string
) {
	function portrait(member: PublicMember) {
		return {
			name: member.name,
			image: mediaUrl(member.imageUrl, cmsOrigin) ?? '/images/pipey.jpg'
		};
	}

	const profilePath =
		profileRoot?.startsWith('/') &&
		!profileRoot.startsWith('//') &&
		!/[\\\p{Cc}]/u.test(profileRoot)
			? profileRoot.replace(/\/?$/, '/')
			: undefined;

	function profile(member: PublicMember) {
		return {
			...portrait(member),
			href: profilePath && profilePath + encodeURIComponent(member.username ?? '')
		};
	}

	return {
		officers: (properties?.officers ?? []).map((member) => ({
			...profile(member),
			title: member.officerTitle,
			bio: sanitizeContent(member.officerBio ?? '', cmsOrigin)
		})),
		board: (properties?.boardOfDirectors ?? []).map(profile),
		history: (properties?.history ?? []).map((member) => ({
			...portrait(member),
			href: '#',
			title: member.officerTitle || 'Board Member'
		}))
	};
}
