import type { ApiLinkModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { resolveLink } from '#lib/server/navigation.ts';

export function prepareButton(link: ApiLinkModelOutput | undefined) {
	if (!link?.title?.trim()) {
		return;
	}

	const resolved = resolveLink(link);
	if (!resolved || (!resolved.external && /^[#?]/.test(resolved.href))) {
		return;
	}

	return { ...resolved, label: link.title };
}
