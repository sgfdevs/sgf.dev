import assert from 'node:assert/strict';
import test from 'node:test';
import type { EventContentModel } from '#lib/server/api/generated/delivery.ts';
import { presenterHref, presenters, upcomingEvents } from '../../src/routes/[...path]/events.ts';

function event(id: string, date: string | null): EventContentModel {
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

test('lowercases presenter links under the published profile route', () => {
	const route = {
		path: '/people/',
		queryString: '?lang=en',
		startItem: { id: 'site', path: null }
	};
	assert.equal(presenterHref(route, 'SpeakerOne'), '/people/speakerone?lang=en');
	assert.equal(presenterHref({ ...route, path: '/people' }, 'A/B'), '/people/a%2Fb?lang=en');
	assert.equal(presenterHref(route, 'Éva'), '/people/%C3%A9va?lang=en');
	assert.equal(presenterHref(undefined, 'SpeakerOne'), undefined);
	assert.equal(presenterHref(route, ' '), undefined);
	assert.equal(presenterHref(route, '..'), undefined);
	assert.equal(presenterHref({ ...route, path: '//other' }, 'SpeakerOne'), undefined);
});

test('keeps presenter order and formatted tags while ignoring empty member pickers', () => {
	const people = presenters(
		{
			items: [
				{
					content: { id: 'empty', contentType: 'presenterPicker', properties: { member: null } },
					settings: null
				},
				{
					content: {
						id: 'guest',
						contentType: 'nonMemberPresenter',
						properties: { presenterName: 'Guest' }
					},
					settings: null
				},
				{
					content: {
						id: 'member',
						contentType: 'presenterPicker',
						properties: {
							member: {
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
							}
						}
					},
					settings: null
				}
			]
		},
		'https://cms.example.org'
	);

	assert.deepEqual(people, [
		{ name: 'Guest', image: undefined, tags: [] },
		{
			name: 'Speaker',
			image: 'https://cms.example.org/media/speaker.svg',
			username: 'SpeakerOne',
			tags: ['Volunteer', '2022-2024 Supporting Member']
		}
	]);
});
