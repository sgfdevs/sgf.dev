import { createContext } from 'svelte';
import type { AccountProfile } from '#lib/server/api/generated/members.ts';
import type { readAccount } from '../routes/[...path]/account/account.server.ts';

export type AccountState = {
	current?: Awaited<ReturnType<typeof readAccount>> & { profile?: AccountProfile };
	unavailable: boolean;
};

export const [getAccount, setAccount] = createContext<AccountState>();
