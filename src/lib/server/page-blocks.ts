import type {
	ApiBlockListModelOutput,
	ApiLinkModelOutput
} from './api/generated/delivery.schemas.ts';
import { renderMarkdown, sanitizeContent } from './content-html.ts';
import { linkHref } from './navigation.ts';

function button(link: ApiLinkModelOutput | undefined, cmsOrigin: string) {
	if (!link?.title?.trim()) {
		return;
	}
	const href = linkHref(link, cmsOrigin);
	if (!href || (link.linkType !== 'External' && /^[#?]/.test(href))) {
		return;
	}
	return {
		href,
		label: link.title,
		newTab: link.target === '_blank',
		external: link.linkType === 'External'
	};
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
