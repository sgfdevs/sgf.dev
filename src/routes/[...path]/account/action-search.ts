import type { ReadonlyURL } from '$app/state';
import type { AccountKind } from './validation.ts';

export function actionSearch(
	kind: AccountKind | 'profile',
	url: ReadonlyURL,
	publishedHref: string | undefined
): string {
	const params = new URL(publishedHref ?? '', url.origin).searchParams;
	for (const name of new Set(params.keys())) {
		if (name.startsWith('/') || name === 'memberId' || name === 'token') {
			params.delete(name);
		}
	}

	return params.size ? `?/${kind}&${params}` : `?/${kind}`;
}
