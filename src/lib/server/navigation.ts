import type {
	ApiLinkModelOutput,
	SiteSettingsContentPropertiesModelOutput
} from './api/generated/delivery.schemas.ts';
import { mediaUrl } from './media.ts';

export type Link = { label: string; href: string; newTab: boolean; external: boolean };
export type MenuItem = Link | { id: string; label: string; children: Link[] };

function destination(link: ApiLinkModelOutput, cmsOrigin: string) {
	switch (link.linkType) {
		case 'Content':
			return link.route?.path;
		case 'Media':
			return mediaUrl(link.url, cmsOrigin);
		case 'External':
			return link.url;
	}
}

export function validLink(href: string) {
	if (href.includes('\\') || /\p{Cc}/u.test(href)) {
		return false;
	}
	if (href.startsWith('/')) {
		return !href.startsWith('//');
	}
	if (href.startsWith('#') || href.startsWith('?')) {
		return href !== '#';
	}

	const url = URL.parse(href);
	if (url?.protocol === 'http:' || url?.protocol === 'https:') {
		return /^https?:\/\/[^/]/i.test(href.trimStart());
	}
	return url?.protocol === 'mailto:' || url?.protocol === 'tel:';
}

export function resolveLink(link: ApiLinkModelOutput, cmsOrigin: string) {
	const path = destination(link, cmsOrigin);
	if (!path) {
		return;
	}
	const href = path + (link.queryString || link.route?.queryString || '');
	if (!validLink(href)) {
		return;
	}
	return {
		href,
		newTab: link.target === '_blank',
		external: link.linkType === 'External'
	};
}

export function navigation(settings: SiteSettingsContentPropertiesModelOutput, cmsOrigin: string) {
	function links(items?: ApiLinkModelOutput[] | null) {
		const result: Link[] = [];
		for (const item of items ?? []) {
			const link = resolveLink(item, cmsOrigin);
			if (link) {
				result.push({ ...link, label: item.title?.trim() ? item.title : link.href });
			}
		}
		return result;
	}

	const main: MenuItem[] = [];
	for (const { content } of settings.mainNavigation?.items ?? []) {
		if (content.contentType === 'navigationLink') {
			main.push(...links(content.properties?.link?.slice(0, 1)));
		} else if (content.contentType === 'navigationDropdown') {
			const label = content.properties?.label;
			const children = links(content.properties?.links);
			if (label?.trim() && children.length) {
				main.push({ id: content.id, label, children });
			}
		}
	}

	return { main, footer: links(settings.footerLinks), social: links(settings.socialLinks) };
}
