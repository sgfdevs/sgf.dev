import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = ({ event, resolve }) => {
	if (event.route.id === '/[...path]') {
		event.setHeaders({
			'cache-control': 'private, no-store',
			'referrer-policy': 'strict-origin'
		});
	}
	return resolve(event);
};
