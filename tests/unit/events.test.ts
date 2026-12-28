import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import type {
	ApiBlockItemModelOutput,
	EventContentModelOutput,
	PublicMemberOutput
} from '#lib/server/api/generated/delivery.schemas.ts';
import { presenters, upcomingEvents } from '#lib/server/pages/events.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

function event(id: string, date: string | null): EventContentModelOutput {
	return {
		contentType: 'event',
		id,
		name: id,
		createDate: '',
		updateDate: '',
		route: { path: null, startItem: { id: 'site', path: null } },
		properties: { date }
	};
}

test('keeps Chicago events for strictly less than an hour and sorts ties in editorial order', () => {
	const items = [
		event('later', '2026-07-03T18:00:00'),
		event('first', '2026-07-01T18:00:01'),
		event('expired', '2026-07-01T18:00:00'),
		event('second', '2026-07-01T18:00:01'),
		event('undated', null)
	];

	const events = upcomingEvents(items, Temporal.Instant.from('2026-07-02T00:00:00Z'));
	assert.deepEqual(
		events.map(({ id }) => id),
		['first', 'second', 'later']
	);
});

test('uses Central standard time in winter, including across midnight', () => {
	const items = [event('late', '2026-01-02T23:30:00')];
	assert.equal(upcomingEvents(items, Temporal.Instant.from('2026-01-03T06:29:59Z')).length, 1);
	assert.equal(upcomingEvents(items, Temporal.Instant.from('2026-01-03T06:30:00Z')).length, 0);
});

test('keeps presenter order and formatted tags while ignoring empty member pickers', () => {
	const member: PublicMemberOutput = {
		name: 'Speaker',
		imageUrl: '/media/speaker.svg',
		tags: ['Volunteer', '2022-2024 Supporting Member'],
		firstName: null,
		lastName: null,
		username: 'SpeakerOne',
		city: null,
		state: null,
		jobTitle: null,
		officerTitle: null,
		officerBio: null
	};
	const emptyPicker: ApiBlockItemModelOutput = {
		content: { id: 'empty', contentType: 'presenterPicker', properties: { member: null } },
		settings: null
	};
	const guest: ApiBlockItemModelOutput = {
		content: {
			id: 'guest',
			contentType: 'nonMemberPresenter',
			properties: { presenterName: 'Guest' }
		},
		settings: null
	};
	const memberPicker: ApiBlockItemModelOutput = {
		content: { id: 'member', contentType: 'presenterPicker', properties: { member } },
		settings: null
	};

	const people = presenters({ items: [emptyPicker, guest, memberPicker] });

	assert.deepEqual(people, [
		{ name: 'Guest', image: '/images/pipey.jpg', tags: [] },
		{
			name: 'Speaker',
			image: 'https://cms.example.org/media/speaker.svg',
			username: 'SpeakerOne',
			tags: ['Volunteer', '2022-2024 Supporting Member']
		}
	]);
});
