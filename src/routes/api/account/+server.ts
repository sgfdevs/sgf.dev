import { readAccount } from '../../[...path]/account/account.server.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	return Response.json(await readAccount(event));
};
