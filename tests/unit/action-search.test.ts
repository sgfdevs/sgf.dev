import assert from 'node:assert/strict';
import { test } from 'vitest';
import { actionSearch } from '../../src/routes/[...path]/account/action-search.ts';

test('submissions use only published parameters, never action names or reset secrets', () => {
	const url = new URL('https://site.test/choose/?memberId=one&token=secret&tag=a');
	const published = '/choose/?tag=b&/logout&tag=c&token=ignored&memberId=ignored';
	assert.equal(actionSearch('resetPassword', url, published), '?/resetPassword&tag=b&tag=c');
	assert.equal(actionSearch('profile', url, published), '?/profile&tag=b&tag=c');
	assert.equal(actionSearch('login', url, undefined), '?/login');
});
