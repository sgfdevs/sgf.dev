import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { cached } from '../../src/lib/server/cache.ts';

test('isolates functions with identical arguments and revalidates each on its own schedule', async () => {
	let now = 100;
	vi.spyOn(performance, 'now').mockImplementation(() => now);
	const load = vi.fn(async (path: string) => path.toUpperCase());
	const read = cached(load);
	const measure = vi.fn(async (path: string) => path.length);
	const length = cached(measure, { revalidate: 1 });
	assert.deepEqual(await Promise.all([read('a'), read('a'), length('a')]), ['A', 'A', 1]);
	assert.equal(load.mock.calls.length, 1);

	now += 2000;
	await read('a');
	await length('a');
	assert.equal(load.mock.calls.length, 1);
	assert.equal(measure.mock.calls.length, 2);
});

test('evicts the least recently used entry across functions', async () => {
	const load = vi.fn(async (key: number) => key);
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
		load.mock.calls.map(([key]) => key),
		[1, 2, 2]
	);
});
