import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { cached } from '../../src/lib/server/cache.ts';
import { cachedContent } from '../../src/lib/server/api/cached-content.ts';

function page(data: string | null, status = 200, headers?: HeadersInit) {
	return { status, headers: new Headers(headers), data };
}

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
	for (let i = 0; i < 199; i++) await other(i);
	await read(1);
	await read(2);
	assert.deepEqual(
		load.mock.calls.map((call) => call.arguments[0]),
		[1, 2, 2]
	);
});

test('serves stale pages through outages, retries and replaces them after recovery', async (t) => {
	let now = 100;
	t.mock.method(performance, 'now', () => now);
	let next = async () => page('first');
	const read = cachedContent(() => next());
	await read();

	now += 3_600_000;
	next = async () => {
		throw new Error('offline');
	};
	assert.equal((await read()).data, 'first');
	await setImmediate();

	now += 3_600_000;
	next = async () => page('unavailable', 503);
	assert.equal((await read()).data, 'first');
	await setImmediate();

	now += 3_600_000;
	next = async () => page('updated');
	assert.equal((await read()).data, 'first');
	await setImmediate();
	assert.equal((await read()).data, 'updated');
});

test('propagates a cold failure and never caches an error response', async () => {
	let calls = 0;
	const read = cachedContent(async () => {
		if (++calls === 1) throw new Error('offline');
		return calls === 2 ? page('offline', 503) : page('recovered');
	});
	await assert.rejects(read(), /offline/);
	assert.equal((await read()).status, 503);
	assert.equal((await read()).data, 'recovered');
});

test('drops stale content after removal, revoked access or a private response', async (t) => {
	let now = 100;
	t.mock.method(performance, 'now', () => now);
	for (const result of [
		page(null),
		page('missing', 404),
		page('unauthorized', 401),
		page('forbidden', 403),
		page('private', 200, { 'cache-control': 'private' }),
		page('private', 200, { 'set-cookie': 'session=value' })
	]) {
		let next = page('original');
		const read = cachedContent(async () => next);
		await read();
		now += 61_000;
		next = result;
		assert.equal((await read()).data, 'original');
		await setImmediate();
		next = page('new');
		assert.equal((await read()).data, 'new');
	}
});
