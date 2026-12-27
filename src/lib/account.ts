import { createContext } from 'svelte';
import type { AccountProfileOutput } from '#lib/server/api/generated/members.schemas.ts';
import type { readAccount } from '../routes/[...path]/account/account.server.ts';

export type AccountState = {
	current?: Awaited<ReturnType<typeof readAccount>> & { profile?: AccountProfileOutput };
	unavailable: boolean;
};

export const [getAccount, setAccount] = createContext<AccountState>();
