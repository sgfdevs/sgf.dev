import assert from 'node:assert/strict';
import test from 'node:test';
import { actionSearch } from '../../src/routes/[...path]/account/action-search.ts';

test('native submissions keep repeated URL values and add only missing published parameters', () => {
	const url = new URL('https://site.test/join/?/logout&tag=a&tag=b&empty=&%2Flogin');
	const published = '/join/?tag=c&via=one&via=two&/resetPassword';
	assert.equal(
		actionSearch('register', url, published, 'native'),
		'?/register&tag=a&tag=b&empty=&via=one&via=two'
	);
	assert.equal(url.search, '?/logout&tag=a&tag=b&empty=&%2Flogin');
});

test('enhanced submissions use only published parameters, never action names or reset secrets', () => {
	const url = new URL('https://site.test/choose/?memberId=one&token=secret&tag=a');
	const published = '/choose/?tag=b&/logout&tag=c&token=ignored&memberId=ignored';
	assert.equal(
		actionSearch('resetPassword', url, published, 'enhanced'),
		'?/resetPassword&tag=b&tag=c'
	);
	assert.equal(actionSearch('login', url, undefined, 'enhanced'), '?/login');
});

test('only native reset keeps the first complete pair and encodes the decoded token once', () => {
	const url = new URL(
		'https://site.test/choose/?token=a%2Bb%2F%3D&memberId=one&token=ignored&memberId=two'
	);
	const published = '/choose/?memberId=wrong&token=wrong';
	assert.equal(
		actionSearch('resetPassword', url, published, 'native'),
		'?/resetPassword&memberId=one&token=a%2Bb%2F%3D'
	);
	assert.equal(actionSearch('profile', url, published, 'native'), '?/profile');
	url.searchParams.delete('memberId');
	assert.equal(actionSearch('resetPassword', url, published, 'native'), '?/resetPassword');
});
