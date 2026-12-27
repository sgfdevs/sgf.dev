import type { ReadonlyURL } from '$app/state';
import type { AccountKind } from './validation.ts';

export function actionSearch(
	kind: AccountKind | 'profile',
	url: ReadonlyURL,
	publishedHref: string | undefined,
	mode: 'native' | 'enhanced'
): string {
	const native = mode === 'native';
	const params = new URLSearchParams(native ? url.search : '');
	const published = new URL(publishedHref ?? '', url.origin).searchParams;
	for (const [name, value] of published) {
		if (!native || !url.searchParams.has(name)) {
			params.append(name, value);
		}
	}

	for (const name of new Set(params.keys())) {
		if (name.startsWith('/') || name === 'memberId' || name === 'token') {
			params.delete(name);
		}
	}

	if (native && kind === 'resetPassword') {
		const memberId = url.searchParams.get('memberId');
		const token = url.searchParams.get('token');
		if (memberId && token) {
			params.set('memberId', memberId);
			params.set('token', token);
		}
	}

	return params.size ? `?/${kind}&${params}` : `?/${kind}`;
}
