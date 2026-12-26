import assert from 'node:assert/strict';
import test from 'node:test';
import { skills } from '../../src/routes/[...path]/skills.ts';
import type { TagContentModel } from '#lib/server/api/generated/delivery.ts';

function directory(path: string) {
	return { path, startItem: { id: 'root', path: 'home' } };
}

function tag(name: string, path: string, displayName?: string): TagContentModel {
	return {
		id: name,
		name,
		contentType: 'tag',
		properties: { displayName },
		route: { path, startItem: { id: 'root', path: 'tags' } },
		createDate: '',
		updateDate: ''
	};
}

test('company skills keep picker order and use the published directory and tag segments', () => {
	const tags = [tag('Typescript', '/skills/ts/', 'TypeScript'), tag('Design', '/topics/art/', '')];
	assert.deepEqual(skills(tags, directory('/people/')), [
		{ name: 'TypeScript', href: '/people/?skill=ts' },
		{ name: 'Design', href: '/people/?skill=art' }
	]);
});

test('skills stay unlinked without a safe directory and distinguish missing and empty pickers', () => {
	const tags = [tag('Design', '/skills/design/')];
	assert.equal(skills(tags)?.[0]?.href, undefined);
	assert.equal(skills(tags, directory('//outside.test/'))?.[0]?.href, undefined);
	assert.equal(skills(null), undefined);
	assert.deepEqual(skills([]), []);
});
