import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cached } from '../../src/lib/server/cache.ts';

test('isolates functions with identical arguments and revalidates each on its own schedule', async (t) => {
	let now = 100;
	t.mock.method(performance, 'now', () => now);
	const load = t.mock.fn(async (path: string) => path.toUpperCase());
	const read = cached(load);
	const measure = t.mock.fn(async (path: string) => path.length);
	const length = cached(measure, { revalidate: 1 });
	assert.deepEqual(await Promise.all([read('a'), read('a'), length('a')]), ['A', 'A', 1]);
	assert.equal(load.mock.callCount(), 1);

	now += 2000;
	await read('a');
	await length('a');
	assert.equal(load.mock.callCount(), 1);
	assert.equal(measure.mock.callCount(), 2);
});

test('evicts the least recently used entry across functions', async (t) => {
	const load = t.mock.fn(async (key: number) => key);
	const read = cached(load);
	const other = cached(async (key: number) => key);
	await read(1);
	await read(2);
	await read(1);
	for (let i = 0; i < 199; i++) {
		await other(i);
	}
	await read(1);
	await read(2);
	assert.deepEqual(
		load.mock.calls.map((call) => call.arguments[0]),
		[1, 2, 2]
	);
});
