import type {
	ApiBlockListModelOutput,
	ApiLinkModelOutput
} from './api/generated/delivery.schemas.ts';
import { renderMarkdown, sanitizeContent } from './content-html.ts';
import { resolveLink } from './navigation.ts';

function button(link: ApiLinkModelOutput | undefined) {
	if (!link?.title?.trim()) {
		return;
	}
	const resolved = resolveLink(link);
	if (!resolved || (!resolved.external && /^[#?]/.test(resolved.href))) {
		return;
	}
	return { ...resolved, label: link.title };
}

export type PageBlocksData = ReturnType<typeof renderPageBlocks>;

export function renderPageBlocks(blocks: ApiBlockListModelOutput | null | undefined) {
	return (blocks?.items ?? [])
		.map(({ content: { contentType, properties } }) => {
			switch (contentType) {
				case 'markdown': {
					return { contentType, html: renderMarkdown(properties?.content) };
				}
				case 'richTextEditor':
					if (!properties?.content) {
						return;
					}
					return { contentType, html: sanitizeContent(properties.content.markup, true) };
				case 'hero':
					return {
						contentType,
						heading: properties?.heading,
						introduction: properties?.introduction,
						button: button(properties?.button?.[0])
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
							button: button(card?.button?.[0])
						});
					}
					return { contentType, cards };
				}
			}
		})
		.filter((block) => block !== undefined);
}
