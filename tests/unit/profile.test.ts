import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { profileHref, profileRoute, profileWebsite } from '#lib/server/pages/profile-links.ts';
import { skillHref } from '#lib/server/pages/skills.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

test('profile routes preserve the published parent and ASCII username case', () => {
	assert.deepEqual(profileRoute('/community/people/MiXeD42/'), {
		parent: '/community/people/',
		username: 'MiXeD42'
	});
	for (const path of [
		'/nobody/',
		'/people//',
		'/people/ab-c/',
		'/people/a_b/',
		'/people/á/',
		'/people/a%2Fb/'
	]) {
		assert.equal(profileRoute(path), undefined);
	}
});

test('profile paths decode ASCII letters and digits once without changing separators', () => {
	assert.deepEqual(profileRoute('/M%45mb%65r/%52ichard%34%32/'), {
		parent: '/MEmber/',
		username: 'Richard42'
	});
	for (const path of [
		'/people/%2fRichard/',
		'/people/%2572ichard/',
		'/people%2Frichard/',
		'/community%2fpeople/richard/',
		'/pe%5Cople/richard/',
		'/pe%3Fople/richard/',
		'/pe%23ople/richard/',
		'/pe%ople/richard/',
		'/people/%7/',
		'/people/%gg/',
		'/people/%C3%A1/'
	]) {
		assert.equal(profileRoute(path), undefined);
	}
});

const root = {
	path: '/community/People/',
	queryString: '?lang=en&from=A%2FB',
	startItem: { id: 'site', path: null }
};

test('profile links keep the published root and query, lowercasing only presenter usernames', () => {
	assert.equal(profileHref(root, 'Ada42'), '/community/People/Ada42?lang=en&from=A%2FB');
	assert.equal(
		profileHref({ ...root, path: '/community/People' }, 'Ada42', 'lowercase'),
		'/community/People/ada42?lang=en&from=A%2FB'
	);
});

test('profile links require an ASCII alphanumeric username before case conversion', () => {
	for (const name of [
		undefined,
		null,
		'',
		' ',
		' Ada',
		'Ada\n',
		'A/B',
		'..',
		'A-B',
		'A_B',
		'%41',
		'Éva',
		'K',
		'Ada９'
	]) {
		assert.equal(profileHref(root, name), undefined);
		assert.equal(profileHref(root, name, 'lowercase'), undefined);
	}
});

test('profile links require a local navigable profile root and a safe query', () => {
	assert.equal(profileHref(undefined, 'Ada'), undefined);
	for (const path of [
		null,
		'',
		'#',
		'/',
		'people/',
		'//other/',
		'/\\other/',
		'/a//b/',
		'/a/../b/',
		'/people?lang=en',
		'/people#bio',
		'/a%2Fb/',
		'/a\nb/'
	]) {
		assert.equal(profileHref({ ...root, path }, 'Ada'), undefined);
	}
	for (const queryString of ['/extra', 'lang=en', '?a=\\b', '?a=\nb']) {
		assert.equal(profileHref({ ...root, queryString }, 'Ada'), undefined);
	}
});

test('profile websites preserve the destination and show a lowercase host', () => {
	assert.deepEqual(profileWebsite('www.Example.test/Work?x=1&y=2'), {
		href: 'https://www.Example.test/Work?x=1&y=2',
		label: 'example.test'
	});
	assert.deepEqual(profileWebsite('www.example.test:8443/Work'), {
		href: 'https://www.example.test:8443/Work',
		label: 'example.test:8443'
	});
	assert.deepEqual(profileWebsite('http://www.Example.test/'), {
		href: 'http://www.Example.test/',
		label: 'example.test'
	});
	for (const url of [
		null,
		'  ',
		'javascript:void(0)',
		'javascript:123',
		'data:text/html,test',
		'//outside.test/',
		'//outside.test:8443/Work',
		'example.test:8443@outside.test/Work',
		'user:pass@example.test:8443/Work',
		'https://user:pass@example.test/'
	]) {
		assert.equal(profileWebsite(url), undefined);
	}
});

test('profile skills keep published directory parameters and the singular skill query', () => {
	const directory = {
		path: '/community/find/',
		queryString: '?sort=name',
		startItem: { id: 'root', path: 'home' }
	};
	assert.equal(skillHref('c#', directory), '/community/find/?sort=name&skill=c%23');
	assert.equal(skillHref(null, directory), undefined);
	assert.equal(skillHref('c#'), undefined);
});
