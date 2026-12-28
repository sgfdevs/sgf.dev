import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import type { CompanyContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { sponsorCards } from '#lib/server/pages/sponsors.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

function company(
	name: string,
	properties: CompanyContentModelOutput['properties']
): CompanyContentModelOutput {
	return {
		contentType: 'company',
		id: name,
		name,
		createDate: '',
		updateDate: '',
		route: { path: `/${name}/`, queryString: '?ref=home', startItem: { id: 'site', path: null } },
		properties
	};
}

test('keeps sponsor order and treats founding status as a badge, not eligibility', () => {
	const cards = sponsorCards([
		company('z', { isSponsor: true }),
		company('former', { isSponsor: false, isFoundingSponsor: true }),
		company('a', { isSponsor: true, isFoundingSponsor: true })
	]);

	assert.deepEqual(
		cards.map(({ href }) => href),
		['/z/?ref=home', '/a/?ref=home']
	);
	assert.ok(!cards[0].founding);
	assert.ok(cards[1].founding);
});

test('keeps sponsors in their parent folder order when child sort positions overlap', () => {
	const first = company('partners/one', { isSponsor: true });
	const second = company('supporters/two', { isSponsor: true });
	const cards = sponsorCards([
		second,
		first,
		{ ...company('partners', {}), contentType: 'companies', properties: {} },
		{ ...company('supporters', {}), contentType: 'companies', properties: {} }
	]);
	assert.deepEqual(
		cards.map((card) => card.name),
		[first.name, second.name]
	);
});

test('labels sponsor websites by hostname and keeps only safe links', () => {
	const href = 'https://www.jobs.piedpiper.example.test:8443/jobs/open/?ref=sgf#apply';
	const [piedPiper, aviato, hooli, raviga] = sponsorCards([
		company('pied-piper', { isSponsor: true, websiteUrl: href }),
		company('aviato', { isSponsor: true, websiteUrl: '/aviato/' }),
		company('hooli', { isSponsor: true, websiteUrl: 'javascript:alert(1)' }),
		company('raviga', { isSponsor: true })
	]);

	assert.deepEqual(piedPiper.website, { href, label: 'jobs.piedpiper.example.test' });
	assert.deepEqual(aviato.website, { href: '/aviato/', label: '/aviato/' });
	assert.equal(hooli.website, null);
	assert.equal(raviga.website, null);
});

test('keeps an embedded www subdomain in the sponsor website label', () => {
	const href = 'https://jobs.www.piedpiper.example.test/';
	const [card] = sponsorCards([company('pied-piper', { isSponsor: true, websiteUrl: href })]);

	assert.deepEqual(card.website, { href, label: 'jobs.www.piedpiper.example.test' });
});
