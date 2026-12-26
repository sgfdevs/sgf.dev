import { LRUCache } from 'lru-cache';

type Action = 'store' | 'discard' | 'retry';
type CacheOptions<T> = {
	revalidate?: number;
	policy?: (value: T) => Action;
};

type Entry = { value: unknown };
type Refresh = () => Promise<Entry & { action: Action }>;

// Rejecting a refresh tells lru-cache to evict it. Cold callers still need the value.
class Discard {
	value: unknown;
	constructor(value: unknown) {
		this.value = value;
	}
}

let nextId = 0;

const cache = new LRUCache<string, Entry, Refresh>({
	max: 200,
	ttlResolution: 0,
	allowStale: true,
	ignoreFetchAbort: true,
	async fetchMethod(_key, stale, { context: refresh, options }) {
		try {
			const { value, action } = await refresh();
			if (action === 'store') {
				return { value };
			}
			if (action === 'discard' || !stale) {
				throw new Discard(value);
			}
		} catch (error) {
			if (!stale || error instanceof Discard) {
				throw error;
			}
		}

		options.ttl = 5_000;
		return stale;
	}
});

export function cached<Args extends unknown[], T>(
	load: (...args: Args) => Promise<T>,
	{ revalidate = 60, policy }: CacheOptions<T> = {}
) {
	if (process.env['NODE_ENV'] === 'development' || revalidate === 0) {
		return load;
	}

	const id = nextId;
	nextId += 1;
	return async (...args: Args): Promise<T> => {
		const key = JSON.stringify([id, ...args]);
		const entry = await cache
			.forceFetch(key, {
				ttl: revalidate * 1000,
				context: async () => {
					const value = await load(...args);
					return { value, action: policy?.(value) ?? 'store' };
				}
			})
			.catch((error: unknown) => {
				if (error instanceof Discard) {
					return error;
				}
				throw error;
			});

		return entry.value as T;
	};
}
