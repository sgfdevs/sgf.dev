import assert from 'node:assert/strict';
import { test } from 'vitest';
import { directoryFilters } from '#lib/directory-filters.ts';

import { getDefaultAPI } from '#lib/server/api/generated/members.ts';

const options = [
	{ id: 42, name: 'Kotlin' },
	{ id: '7', name: 'Go' },
	{ id: 11, name: 'C#' }
];

test('only published skill IDs reach search, once each in CMS order', () => {
	const url = new URL('https://example.org/team/?skills=11,42&skills=42,123&skills=*');
	const { skills, filters } = directoryFilters(options, url);
	assert.deepEqual(skills, ['42', '11']);
	const api = getDefaultAPI(fetch);
	assert.equal(
		api.getGetApiDirectorySearchUrl({ skills }),
		'/api/directory/search?skills=42&skills=11'
	);
	assert.deepEqual(filters, [
		{ name: 'Kotlin', active: true, href: '?skills=11' },
		{ name: 'Go', active: false, href: '?skills=42%2C7%2C11' },
		{ name: 'C#', active: true, href: '?skills=42' }
	]);
});

test('ignores singular skill links and keeps unrelated parameters when toggling', () => {
	const url = new URL('https://example.org/team/?skill=go&ref=home&skills=,');
	const { skills, filters } = directoryFilters(options, url);
	assert.deepEqual(skills, []);
	assert.equal(filters[1].href, '?ref=home&skills=7');
	assert.equal(
		directoryFilters(options, new URL(filters[1].href, url)).filters[1].href,
		'?ref=home'
	);
});

test('removing the final skill returns to the published path', () => {
	const url = new URL('https://example.org/team/?skills=7');
	assert.equal(directoryFilters(options, url).filters[1].href, '/team/');
	assert.deepEqual(directoryFilters([], url), { skills: [], filters: [] });
});
