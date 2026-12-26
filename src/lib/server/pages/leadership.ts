import type {
	IApiContentRouteModel,
	LeadershipContentPropertiesModel,
	PublicMember
} from '#lib/server/api/generated/delivery.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { sanitizeContent } from '#lib/server/page-blocks.ts';
import { profileHref } from './profile-links.ts';

export type LeadershipData = ReturnType<typeof leadershipMembers>;

export function leadershipMembers(
	properties: LeadershipContentPropertiesModel | null | undefined,
	profileRoot: IApiContentRouteModel | undefined,
	cmsOrigin: string
) {
	function portrait(member: PublicMember) {
		return {
			name: member.name,
			image: mediaUrl(member.imageUrl, cmsOrigin) ?? '/images/pipey.jpg'
		};
	}

	function profile(member: PublicMember) {
		return {
			...portrait(member),
			href: profileHref(profileRoot, member.username)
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
