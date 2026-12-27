import type { LayoutServerData } from '../../$types';
import type { ResolvedPage } from '../resolve-page.server.ts';
import { codeOfConductLink, destination, isAccountPage } from './account.server.ts';
import type { AccountKind } from './validation.ts';

export function loadAccountPage(
	page: Extract<ResolvedPage, { contentType: AccountKind | 'profile' }>,
	{ accountLinks, homeUrl }: LayoutServerData,
	url: URL
) {
	const { contentType, name, properties } = page;
	const published = isAccountPage(accountLinks, contentType, url.pathname);
	if (contentType === 'profile') {
		return { contentType, name, profileEditor: published };
	}

	const route = contentType === 'register' ? properties?.codeOfConductPage?.route : undefined;
	const target = destination(contentType, accountLinks, homeUrl);
	const invalidLink =
		contentType === 'resetPassword' &&
		(!url.searchParams.get('memberId')?.trim() || !url.searchParams.get('token')?.trim());

	return {
		contentType,
		name,
		account: {
			kind: contentType,
			codeOfConduct: codeOfConductLink(route),
			disabled: !published || !target,
			invalidLink
		}
	};
}
