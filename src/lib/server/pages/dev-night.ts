import { CMS_URL } from '$app/env/private';
import type { IApiContentModel } from '#lib/server/api/generated/delivery.ts';
import { getCollection } from '#lib/server/api/content.ts';
import { validLink } from '#lib/server/navigation.ts';
import { presenters, upcomingEvents } from './events.ts';
import { profileHref } from './profile-links.ts';

export type DevNightData = NonNullable<Awaited<ReturnType<typeof devNight>>>;

export async function devNight(items: IApiContentModel[], hostGroupId?: string) {
	const [event] = upcomingEvents(items);
	if (!event) return null;

	const profile = items.find((item) => item.contentType === 'memberProfile')?.route;
	const children = await getCollection({
		fetch: `children:${event.id}`,
		filter: ['contentType:presentation'],
		fields: 'properties[group,presenters,meetupURL]'
	});
	const talks = [];
	for (const item of children) {
		if (item.contentType !== 'presentation') continue;
		const props = item.properties;
		const group = props?.group?.[0];
		const path = group?.route.path;
		const href = path && path + (group.route.queryString ?? '');
		const meetup = props?.meetupURL;
		talks.push({
			title: item.name,
			meetup: meetup && validLink(meetup) ? meetup : null,
			group:
				group && group.id !== hostGroupId && href && validLink(href)
					? { name: group.name, href }
					: null,
			people: presenters(props?.presenters, CMS_URL).map(({ name, image, username }) => ({
				name,
				image,
				href: profileHref(profile, username, 'lowercase')
			}))
		});
	}
	if (!talks.length) return null;
	return {
		datetime: event.date.toString(),
		date: event.date.toLocaleString('en-US', { dateStyle: 'medium' }),
		talks
	};
}
