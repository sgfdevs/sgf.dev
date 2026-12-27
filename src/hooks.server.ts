import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	const { route, url } = event;
	if (route.id === '/[...path]') {
		event.setHeaders({ 'referrer-policy': 'strict-origin' });
	}

	const response = await resolve(event);
	const credentials = url.searchParams.has('memberId') || url.searchParams.has('token');
	if (route.id === '/api/account' || credentials) {
		response.headers.set('cache-control', 'private, no-store');
	}
	return response;
};
