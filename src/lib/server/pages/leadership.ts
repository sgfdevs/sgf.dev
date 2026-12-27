import type {
	IApiContentRouteModelOutput,
	LeadershipContentPropertiesModelOutput,
	PublicMemberOutput
} from '#lib/server/api/generated/delivery.schemas.ts';
import { sanitizeContent } from '#lib/server/content-html.ts';
import { mediaUrl } from '#lib/server/media.ts';
import { profileHref } from './profile-links.ts';

export type LeadershipData = ReturnType<typeof leadershipMembers>;

export function leadershipMembers(
	properties: LeadershipContentPropertiesModelOutput | null | undefined,
	profileRoot: IApiContentRouteModelOutput | undefined,
	cmsOrigin: string
) {
	function portrait(member: PublicMemberOutput) {
		return {
			name: member.name,
			image: mediaUrl(member.imageUrl, cmsOrigin) ?? '/images/pipey.jpg'
		};
	}

	function profile(member: PublicMemberOutput) {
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
