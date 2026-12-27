import type { IApiMediaWithCropsModelOutput } from './api/generated/delivery.schemas.ts';

export function mediaUrl(value: string | null | undefined, cmsOrigin: string) {
	if (!value || value.startsWith('//')) {
		return;
	}

	const absolute = URL.parse(value);
	if (absolute) {
		if (
			!['https:', 'http:'].includes(absolute.protocol) ||
			absolute.username ||
			absolute.password
		) {
			return;
		}
		return value;
	}

	const url = URL.parse(value, cmsOrigin);
	if (url?.origin === cmsOrigin && url.pathname.startsWith('/media/')) {
		return url.href;
	}
}

export function imageSource(media: IApiMediaWithCropsModelOutput | undefined, cmsOrigin: string) {
	if (media?.mediaType !== 'Image' && media?.mediaType !== 'umbracoMediaVectorGraphics') {
		return;
	}

	const src = mediaUrl(media.url, cmsOrigin);
	if (!src) {
		return;
	}

	return {
		src,
		width: media.width ?? undefined,
		height: media.height ?? undefined
	};
}
