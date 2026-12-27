import type {
	ApiBlockItemModelOutput,
	ApiBlockListModelOutput
} from '#lib/server/api/generated/delivery.schemas.ts';
import { renderMarkdown, sanitizeContent } from '#lib/server/content-html.ts';
import { prepareCards } from './card-grid.server.ts';
import { prepareHero } from './hero.server.ts';

function prepareBlock({ content }: ApiBlockItemModelOutput) {
	const { contentType, properties } = content;

	switch (contentType) {
		case 'markdown':
			return { contentType, html: renderMarkdown(properties?.content) };
		case 'richTextEditor':
			if (!properties?.content) {
				return;
			}
			return { contentType, html: sanitizeContent(properties.content.markup, true) };
		case 'hero':
			return { contentType, ...prepareHero(properties) };
		case 'cardGrid':
			if (!properties?.cards?.items.length) {
				return;
			}
			return { contentType, cards: prepareCards(properties.cards) };
	}
}

export type PageBlocksData = ReturnType<typeof renderPageBlocks>;

export function renderPageBlocks(blocks: ApiBlockListModelOutput | null | undefined) {
	return (blocks?.items ?? []).map(prepareBlock).filter((block) => block !== undefined);
}
