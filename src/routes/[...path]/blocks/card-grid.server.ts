import type { ApiBlockListModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { prepareButton } from './block-button.server.ts';

export type CardGridData = ReturnType<typeof prepareCards>;

export function prepareCards(blocks: ApiBlockListModelOutput) {
	const cards = [];
	for (const { content } of blocks.items) {
		if (content.contentType !== 'card') {
			continue;
		}

		const card = content.properties;
		cards.push({
			heading: card?.heading,
			description: card?.description,
			featured: card?.featured,
			button: prepareButton(card?.button?.[0])
		});
	}
	return cards;
}
