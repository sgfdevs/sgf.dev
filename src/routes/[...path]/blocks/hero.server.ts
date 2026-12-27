import type { HeroElementPropertiesModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { prepareButton } from './block-button.server.ts';

export type HeroData = ReturnType<typeof prepareHero>;

export function prepareHero(properties: HeroElementPropertiesModelOutput) {
	return {
		heading: properties?.heading,
		introduction: properties?.introduction,
		button: prepareButton(properties?.button?.[0])
	};
}
