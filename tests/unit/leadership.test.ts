import assert from 'node:assert/strict';
import test from 'node:test';
import type { PublicMember } from '#lib/server/api/generated/delivery.ts';
import { leadershipMembers } from '../../src/routes/[...path]/leadership.server.ts';

const cmsOrigin = 'https://cms.example.org';
const member: PublicMember = {
	name: 'Avery',
	username: 'avery',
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
		'/people/',
		cmsOrigin
	);

	assert.deepEqual(officers, [
		{
			name: 'Avery',
			image: `${cmsOrigin}/media/avatar.jpg`,
			href: '/people/avery',
			title: 'Secretary',
			bio: `<p><a href="${cmsOrigin}/media/bio.pdf">Bio</a></p>`
		}
	]);
	assert.deepEqual(
		board.map(({ href }) => href),
		['/people/jo%3F', '/people/avery']
	);
	assert.deepEqual(history, [
		{ name: 'Jo', image: '/images/pipey.jpg', href: '#', title: 'Board Member' }
	]);
});

test('keeps empty sections and never invents a profile route', () => {
	for (const root of [null, '//other.example.org/', '/\\other.example.org/']) {
		const { officers, board, history } = leadershipMembers({ officers: [member] }, root, cmsOrigin);
		assert.equal(officers[0]?.href, undefined);
		assert.deepEqual(board, []);
		assert.deepEqual(history, []);
	}
});
