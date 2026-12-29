import { createContext } from 'svelte';
import type { AccountProfileOutput } from '#lib/server/api/generated/members.schemas.ts';
import type { readAccount } from '../routes/[...path]/account/account.server.ts';

type Account = Awaited<ReturnType<typeof readAccount>>;

export type AccountState = {
	current?: Account & { profile?: AccountProfileOutput };
	previousSession?: Pick<Account, 'name' | 'requestToken'>;
	unavailable: boolean;
	clear: () => void;
};

export const [getAccount, setAccount] = createContext<AccountState>();
