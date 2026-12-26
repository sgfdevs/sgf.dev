import { SEARCH_INDEXING_ENABLED } from '$app/env/private';

export function GET() {
	return new Response(`User-agent: *\n${SEARCH_INDEXING_ENABLED ? 'Allow' : 'Disallow'}: /\n`, {
		headers: { 'Content-Type': 'text/plain' }
	});
}
