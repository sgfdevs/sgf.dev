import assert from 'node:assert/strict';
import { test } from 'vitest';
import type { CompanyContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { sponsorCards } from '#lib/server/pages/sponsors.ts';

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
	const cards = sponsorCards(
		[
			company('z', { isSponsor: true }),
			company('former', { isSponsor: false, isFoundingSponsor: true }),
			company('a', { isSponsor: true, isFoundingSponsor: true })
		],
		'https://cms.example.org'
	);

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
	const cards = sponsorCards(
		[
			second,
			first,
			{ ...company('partners', {}), contentType: 'companies', properties: {} },
			{ ...company('supporters', {}), contentType: 'companies', properties: {} }
		],
		'https://cms.example.org'
	);
	assert.deepEqual(
		cards.map((card) => card.name),
		[first.name, second.name]
	);
});

test('formats website labels like Razor without rewriting links or exposing unsafe URLs', () => {
	const href = 'https://www.example.org/jobs/open/';
	const cards = sponsorCards(
		[
			company('valid', { isSponsor: true, websiteUrl: href }),
			company('unsafe', { isSponsor: true, websiteUrl: 'javascript:alert(1)' })
		],
		'https://cms.example.org'
	);

	assert.deepEqual(cards[0].website, { href, label: 'example.orgjobsopen' });
	assert.equal(cards[1].website, null);
});
