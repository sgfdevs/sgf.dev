import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import type { PublicMemberOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { leadershipMembers } from '#lib/server/pages/leadership.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

const member: PublicMemberOutput = {
	name: 'Avery',
	username: 'Avery42',
	firstName: null,
	lastName: null,
	imageUrl: '/media/avatar.jpg',
	city: null,
	state: null,
	jobTitle: null,
	officerTitle: 'Secretary',
	officerBio: '<p onclick="bad()"><a href="/media/bio.pdf">Bio</a><script>bad()</script></p>',
	tags: []
};

test('keeps picker order and publishes only the fields each leadership section uses', () => {
	const former = { ...member, name: 'Jo', username: 'jo?', imageUrl: null, officerTitle: '' };
	const { officers, board, history } = leadershipMembers(
		{ officers: [member], boardOfDirectors: [former, member], history: [former] },
		{ path: '/people/', queryString: '?lang=en', startItem: { id: 'site', path: null } }
	);

	assert.deepEqual(officers, [
		{
			name: 'Avery',
			image: 'https://cms.example.org/media/avatar.jpg',
			href: '/people/Avery42?lang=en',
			title: 'Secretary',
			bio: '<p><a href="https://cms.example.org/media/bio.pdf" data-sveltekit-reload="true">Bio</a></p>'
		}
	]);
	assert.deepEqual(
		board.map(({ href }) => href),
		[undefined, '/people/Avery42?lang=en']
	);
	assert.deepEqual(history, [
		{ name: 'Jo', image: '/images/pipey.jpg', href: '#', title: 'Board Member' }
	]);
});

test('keeps empty sections and never invents a profile route', () => {
	const { officers, board, history } = leadershipMembers({ officers: [member] }, undefined);
	assert.equal(officers[0]?.href, undefined);
	assert.deepEqual(board, []);
	assert.deepEqual(history, []);
});
