import type {
	ApiBlockListModel,
	IApiContentModel,
	IApiContentRouteModel
} from '#lib/server/api/generated/delivery.ts';
import { imageSource, mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';

export function upcomingEvents(items: IApiContentModel[], now = Temporal.Now.instant()) {
	const localTime = now.toZonedDateTimeISO('America/Chicago').toPlainDateTime();
	const events = [];
	for (const item of items) {
		if (item.contentType !== 'event' || !item.properties?.date) continue;
		const date = Temporal.PlainDateTime.from(item.properties.date);
		if (Temporal.PlainDateTime.compare(date.add({ hours: 1 }), localTime) > 0) {
			events.push({ id: item.id, name: item.name, date });
		}
	}
	return events.sort((a, b) => Temporal.PlainDateTime.compare(a.date, b.date));
}

export function presenters(blocks: ApiBlockListModel | null | undefined, cmsOrigin: string) {
	const people = [];
	for (const { content } of blocks?.items ?? []) {
		if (content.contentType === 'presenterPicker' && content.properties?.member) {
			const { name, imageUrl, tags, username } = content.properties.member;
			people.push({ name, image: mediaUrl(imageUrl, cmsOrigin), tags, username });
		} else if (content.contentType === 'nonMemberPresenter') {
			people.push({
				name: content.properties?.presenterName ?? 'Presenter',
				image: imageSource(content.properties?.profileImage?.[0], cmsOrigin)?.src,
				tags: []
			});
		}
	}
	return people;
}

export function presenterHref(route: IApiContentRouteModel | undefined, username?: string | null) {
	if (!route?.path?.startsWith('/') || !username?.trim() || username === '.' || username === '..')
		return;
	const root = route.path.endsWith('/') ? route.path : route.path + '/';
	const href = root + encodeURIComponent(username.toLowerCase()) + (route.queryString ?? '');
	if (validLink(href)) return href;
}
