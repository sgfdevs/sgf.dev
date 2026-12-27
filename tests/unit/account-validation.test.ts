import assert from 'node:assert/strict';
import { test } from 'vitest';
import { fieldError } from '../../src/routes/[...path]/account/validation.ts';

test('login uses the Umbraco label and accepts existing credentials outside registration rules', () => {
	assert.equal(fieldError('login', 'Username', ''), 'The User name field is required.');
	assert.equal(fieldError('login', 'Username', 'example.member'), undefined);
	assert.equal(fieldError('login', 'Password', 'short'), undefined);
});

test('login, registration and reset accept 256 characters and reject 257', () => {
	const atLimit = 'Abcdef1!'.repeat(32);
	for (const kind of ['login', 'register', 'resetPassword'] as const) {
		assert.equal(fieldError(kind, 'Password', atLimit), undefined, kind);
		assert.equal(
			fieldError(kind, 'Password', atLimit + 'a'),
			'The field Password must be a string with a maximum length of 256.',
			kind
		);
	}
});

test('registration accepts only alphanumeric usernames and the two exact challenge answers', () => {
	assert.equal(fieldError('register', 'Username', 'example42'), undefined);
	assert.equal(
		fieldError('register', 'Username', 'example.member'),
		'Only alpha numeric characters allowed.'
	);
	assert.equal(
		fieldError('register', 'ChallengeQuestion', ''),
		'The Null Check field is required.'
	);
	for (const answer of ['SGF', 'sgf']) {
		assert.equal(fieldError('register', 'ChallengeQuestion', answer), undefined, answer);
	}
	for (const answer of ['Sgf', 'sgf ', 'SGF!']) {
		assert.equal(
			fieldError('register', 'ChallengeQuestion', answer),
			'Better luck next time.',
			answer
		);
	}
});

test('registration and reset use the same length, case, digit and punctuation rules', () => {
	for (const kind of ['register', 'resetPassword'] as const) {
		assert.equal(fieldError(kind, 'Password', 'Abcdef1-'), undefined, kind);
		for (const password of ['Abcde1!', 'abcdef1!', 'ABCDEF1!', 'Abcdefg!', 'Abcdef1_']) {
			assert.match(
				fieldError(kind, 'Password', password) ?? '',
				/^You know the drill/,
				kind + ': ' + password
			);
		}
	}
});

test('confirmation is required and must match case exactly', () => {
	assert.equal(
		fieldError('resetPassword', 'ConfirmPassword', '', 'Abcdef1!'),
		'The Confirm Password field is required.'
	);
	assert.equal(
		fieldError('resetPassword', 'ConfirmPassword', 'abcdef1!', 'Abcdef1!'),
		'Passwords do not match.'
	);
	assert.equal(fieldError('resetPassword', 'ConfirmPassword', 'Abcdef1!', 'Abcdef1!'), undefined);
});
