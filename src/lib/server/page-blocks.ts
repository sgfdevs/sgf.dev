import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import type {
	ApiBlockListModelOutput,
	ApiLinkModelOutput
} from './api/generated/delivery.schemas.ts';
import { mediaUrl } from './media.ts';
import { linkHref } from './navigation.ts';

function button(link: ApiLinkModelOutput | undefined, cmsOrigin: string) {
	if (!link?.title?.trim()) {
		return;
	}
	const href = linkHref(link, cmsOrigin);
	if (!href || (link.linkType !== 'External' && /^[#?]/.test(href))) {
		return;
	}
	return { href, label: link.title, newTab: link.target === '_blank' };
}

export function contentOptions(cmsOrigin: string, richText = false) {
	return {
		allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
		transformTags: {
			img(tagName, attribs) {
				const src = mediaUrl(attribs['src'], cmsOrigin);
				return {
					tagName,
					attribs: { ...attribs, src: src ?? '', alt: attribs['alt'] ?? '', loading: 'lazy' }
				};
			},
			a(tagName, attribs) {
				const href = attribs['href'];
				if (href?.startsWith('/media/') || href?.startsWith('media/')) {
					attribs['href'] = mediaUrl(href, cmsOrigin) ?? '';
				} else if (richText && href !== undefined && !href.trim()) {
					attribs['href'] = '#';
				}
				return { tagName, attribs };
			}
		},
		exclusiveFilter({ tag, attribs }) {
			if (richText && tag === 'a' && attribs['href']?.trim() === '#') {
				return 'excludeTag';
			}
			return tag === 'img' && !attribs['src'];
		}
	} satisfies sanitizeHtml.IOptions;
}

export function sanitizeContent(html: string, cmsOrigin: string, richText = false) {
	return sanitizeHtml(html, contentOptions(cmsOrigin, richText));
}

export function renderMarkdown(source: string | null | undefined, cmsOrigin: string) {
	return sanitizeContent(marked.parse(source ?? '', { async: false }), cmsOrigin);
}

export type PageBlocksData = ReturnType<typeof renderPageBlocks>;

export function renderPageBlocks(
	blocks: ApiBlockListModelOutput | null | undefined,
	cmsOrigin: string
) {
	return (blocks?.items ?? [])
		.map(({ content: { contentType, properties } }) => {
			switch (contentType) {
				case 'markdown': {
					return { contentType, html: renderMarkdown(properties?.content, cmsOrigin) };
				}
				case 'richTextEditor':
					if (!properties?.content) {
						return;
					}
					return { contentType, html: sanitizeContent(properties.content.markup, cmsOrigin, true) };
				case 'hero':
					return {
						contentType,
						heading: properties?.heading,
						introduction: properties?.introduction,
						button: button(properties?.button?.[0], cmsOrigin)
					};
				case 'cardGrid': {
					if (!properties?.cards?.items.length) {
						return;
					}
					const cards = [];
					for (const { content } of properties.cards.items) {
						if (content.contentType !== 'card') {
							continue;
						}
						const card = content.properties;
						cards.push({
							heading: card?.heading,
							description: card?.description,
							featured: card?.featured,
							button: button(card?.button?.[0], cmsOrigin)
						});
					}
					return { contentType, cards };
				}
			}
		})
		.filter((block) => block !== undefined);
}
