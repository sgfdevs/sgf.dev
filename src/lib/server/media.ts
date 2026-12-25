import type { IApiMediaWithCropsModel } from './api/generated/delivery.ts';

export function mediaUrl(value: string | null | undefined, origin: string) {
	if (!value) return;

	if (value.startsWith('/media/')) {
		const url = new URL(value, origin);
		if (url.pathname.startsWith('/media/')) return url.href;
		return;
	}

	const url = URL.parse(value);
	if (url && ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) {
		return value;
	}
}

export function imageSource(media: IApiMediaWithCropsModel | undefined, origin: string) {
	if (media?.mediaType !== 'Image' && media?.mediaType !== 'umbracoMediaVectorGraphics') return;

	const src = mediaUrl(media.url, origin);
	if (!src) return;

	return {
		src,
		width: media.width ?? undefined,
		height: media.height ?? undefined
	};
}
