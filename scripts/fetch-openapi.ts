import { writeFile } from 'node:fs/promises';
import { cmsOrigin } from '../src/env.ts';

const url = new URL('/umbraco/openapi/delivery.json', cmsOrigin(process.env['CMS_URL']));
const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
if (!response.ok) {
	throw new Error(`Failed to fetch the Delivery API specification: HTTP ${response.status}`);
}

const spec = await response.json();
if (!spec.components?.schemas?.IApiContentResponseModel?.oneOf?.length) {
	throw new Error('Expected the Umbraco Delivery API specification with typed content schemas');
}

await writeFile('openapi/umbraco-delivery.json', JSON.stringify(spec, null, 2) + '\n');
