import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	const { route, request, url } = event;
	if (route.id === '/[...path]') {
		event.setHeaders({ 'referrer-policy': 'strict-origin' });
	}

	const credentials = url.searchParams.has('memberId') || url.searchParams.has('token');
	if (route.id === '/api/account' || request.method === 'POST' || credentials) {
		event.setHeaders({ 'cache-control': 'private, no-store' });
	}

	const response = await resolve(event);
	if (response.status >= 400 || response.headers.has('set-cookie')) {
		response.headers.set('cache-control', 'private, no-store');
	}
	return response;
};
