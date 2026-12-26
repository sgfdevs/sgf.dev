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

for (const [method, path, operationId] of [
	['get', '/api/account/antiforgery', 'GetApiAccountAntiforgery'],
	['post', '/api/account/forgot-password', 'PostApiAccountForgotPassword'],
	['post', '/api/account/image', 'PostApiAccountImage'],
	['post', '/api/account/login', 'PostApiAccountLogin'],
	['post', '/api/account/logout', 'PostApiAccountLogout'],
	['get', '/api/account/profile', 'GetApiAccountProfile'],
	['post', '/api/account/profile', 'PostApiAccountProfile'],
	['post', '/api/account/register', 'PostApiAccountRegister'],
	['post', '/api/account/reset-password', 'PostApiAccountResetPassword'],
	['get', '/api/account/session', 'GetApiAccountSession'],
	['get', '/api/directory/filters/skills', 'GetApiDirectoryFiltersSkills'],
	['get', '/api/directory/search', 'GetApiDirectorySearch'],
	['get', '/api/directory/featured', 'GetApiDirectoryFeatured'],
	['get', '/api/members/{username}', 'GetApiMembersByUsername'],
	['post', '/api/newsletter/signup', 'PostApiNewsletterSignup']
] as const) {
	if (defaults.paths?.[path]?.[method]?.operationId !== operationId) {
		throw new Error(
			`Expected ${operationId} for ${method.toUpperCase()} ${path} in the Umbraco default API specification`
		);
	}
}

await writeFile('openapi/umbraco-delivery.json', JSON.stringify(delivery, null, 2) + '\n');
await writeFile('openapi/umbraco-default.json', JSON.stringify(defaults, null, 2) + '\n');
