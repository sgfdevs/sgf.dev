import { createContext } from 'svelte';
import type { readAccount } from '../routes/[...path]/account/account.server.ts';

export type AccountState = {
	current?: Awaited<ReturnType<typeof readAccount>>;
	unavailable: boolean;
};

export const [getAccount, setAccount] = createContext<AccountState>();
