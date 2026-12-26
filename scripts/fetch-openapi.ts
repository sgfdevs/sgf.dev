import { writeFile } from 'node:fs/promises';
import { cmsOrigin } from '../src/env.ts';

const origin = cmsOrigin(process.env['CMS_URL']);

async function fetchSpec(name: string) {
	const url = new URL(`/umbraco/openapi/${name}.json`, origin);
	const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
	if (!response.ok) {
		throw new Error(`Failed to fetch ${url.pathname}: HTTP ${response.status}`);
	}
	return response.json();
}

const [delivery, defaults] = await Promise.all([fetchSpec('delivery'), fetchSpec('default')]);
if (!delivery.components?.schemas?.IApiContentResponseModel?.oneOf?.length) {
	throw new Error('Expected the Umbraco Delivery API specification with typed content schemas');
}

for (const path of [
	'/api/directory/filters/skills',
	'/api/directory/search',
	'/api/directory/featured',
	'/api/members/{username}'
]) {
	if (!defaults.paths?.[path]?.get?.operationId) {
		throw new Error(`Expected GET ${path} in the Umbraco default API specification`);
	}
}

await writeFile('openapi/umbraco-delivery.json', JSON.stringify(delivery, null, 2) + '\n');
await writeFile('openapi/umbraco-default.json', JSON.stringify(defaults, null, 2) + '\n');
