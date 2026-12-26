import assert from 'node:assert/strict';
import test from 'node:test';
import { profileRoute, profileWebsite } from '../../src/routes/[...path]/profile.ts';
import { skillHref } from '../../src/routes/[...path]/skills.ts';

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
