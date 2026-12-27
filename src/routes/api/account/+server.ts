import { readAccount } from '../../[...path]/account/account.server.ts';
import { loadProfile } from '../../[...path]/account/profile.server.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	event.setHeaders({ 'cache-control': 'private, no-store' });

	const account = await readAccount(event);
	if (account.name === null || !event.url.searchParams.has('profile')) {
		return Response.json(account);
	}

	const profile = await loadProfile(event);
	if (!profile) {
		return Response.json({ name: null, requestToken: null });
	}
	return Response.json({ ...account, profile });
};
