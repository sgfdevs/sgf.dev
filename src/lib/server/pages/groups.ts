import { CMS_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { getCollection, groupPresentationBatchQuery } from '#lib/server/api/content.ts';
import type {
	GroupContentResponseModelOutput,
	PresentationContentResponseModelOutput
} from '#lib/server/api/generated/delivery.schemas.ts';
import { renderMarkdown } from '#lib/server/content-html.ts';
import { imageSource, mediaUrl } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { skills } from './skills.ts';
import { presenters, upcomingEvents } from './events.ts';

export type GroupsData = Awaited<ReturnType<typeof groupListing>>;

export async function groupListing(id: string, hostGroupId?: string) {
	const items = await getCollection({
		fetch: `children:${id}`,
		filter: ['contentType:group'],
		fields: 'properties[aboutText,groupImage,leaders]'
	});
	const groups = [];
	for (const group of items) {
		if (group.contentType !== 'group' || group.id === hostGroupId) {
			continue;
		}
		const path = group.route.path;
		if (!group.name || !path || !validLink(path)) {
			error(502, 'Invalid CMS response');
		}
		const props = group.properties;
		groups.push({
			name: group.name,
			href: path + (group.route.queryString ?? ''),
			image: imageSource(props?.groupImage?.[0], CMS_URL)?.src,
			about: renderMarkdown(props?.aboutText, CMS_URL),
			leaders: props?.leaders?.map(({ name, imageUrl, firstName, lastName }) => ({
				name,
				image: mediaUrl(imageUrl, CMS_URL),
				label: `${firstName ?? ''} ${lastName?.trim() ? lastName[0] + '.' : ''}`
			}))
		});
	}
	return groups;
}

const eventBatchSize = 40;

async function presentationsByEvent(eventIds: string[]) {
	const items = await getCollection(groupPresentationBatchQuery(eventIds));
	const presentations = items.filter((item) => item.contentType === 'presentation');
	return Map.groupBy(presentations, ({ properties }) => {
		const parentId = properties?.parentEventId;
		if (!parentId || !eventIds.includes(parentId)) {
			error(502, 'Invalid CMS response');
		}
		return parentId;
	});
}

function groupTalk(
	item: PresentationContentResponseModelOutput,
	eventName: string | null | undefined
) {
	const people = presenters(item.properties?.presenters, CMS_URL);
	const [first] = people;
	return {
		title: item.name,
		event: eventName,
		primary: first && { name: first.name, image: first.image, tags: first.tags },
		names: people.map((person) => person.name)
	};
}

async function groupPresentations(events: ReturnType<typeof upcomingEvents>, groupId: string) {
	const talks = [];
	for (let start = 0; start < events.length; start += eventBatchSize) {
		const batch = events.slice(start, start + eventBatchSize);
		const byEvent = await presentationsByEvent(batch.map((event) => event.id));

		for (const event of batch) {
			for (const item of byEvent.get(event.id) ?? []) {
				if (item.properties?.group?.[0]?.id === groupId) {
					talks.push(groupTalk(item, event.name));
				}
			}
		}
	}
	return talks;
}

export type GroupData = Awaited<ReturnType<typeof groupDetails>>;

export async function groupDetails(group: GroupContentResponseModelOutput) {
	const items = await getCollection({
		fetch: `descendants:${group.route.startItem.id}`,
		filter: ['contentType:event,directory'],
		fields: 'properties[date]',
		cache: 'no-store'
	});
	const presentations = await groupPresentations(upcomingEvents(items), group.id);
	const props = group.properties;
	const directory = items.find((item) => item.contentType === 'directory')?.route;
	const website = props?.websiteUrl && validLink(props.websiteUrl) ? props.websiteUrl : null;
	const socials = [
		{ href: website, label: website, brand: false, icon: '\uf0ac' },
		{ href: props?.twitterUrl, label: 'Twitter', brand: true, icon: '\uf099' },
		{ href: props?.linkedInUrl, label: 'LinkedIn', brand: true, icon: '\uf08c' },
		{ href: props?.facebookUrl, label: 'Facebook', brand: true, icon: '\uf09a' },
		{ href: props?.instagramUrl, label: 'Instagram', brand: true, icon: '\uf16d' },
		{ href: props?.youTubeUrl, label: 'Youtube', brand: true, icon: '\uf167' }
	].filter(({ href }) => href && validLink(href));

	return {
		about: renderMarkdown(props?.aboutText, CMS_URL),
		image: imageSource(props?.groupImage?.[0], CMS_URL)?.src,
		location: props?.location,
		established: props?.establishedText,
		website,
		socials,
		skills: skills(props?.skillTags, directory) ?? [],
		presentations,
		leaders: (props?.leaders ?? []).map(({ name, city, state, imageUrl, tags }) => ({
			name,
			image: mediaUrl(imageUrl, CMS_URL),
			location: `${city ?? ''}, ${state ?? ''}`,
			tags
		}))
	};
}
