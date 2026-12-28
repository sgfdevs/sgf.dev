import { CMS_URL } from '$app/env/private';
import type { IApiMediaWithCropsModelOutput } from './api/generated/delivery.schemas.ts';

export function mediaUrl(value: string | null | undefined) {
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

	const url = URL.parse(value, CMS_URL);
	if (url?.origin === CMS_URL && url.pathname.startsWith('/media/')) {
		return url.href;
	}
}

export function imageSource(media: IApiMediaWithCropsModelOutput | undefined) {
	if (media?.mediaType !== 'Image' && media?.mediaType !== 'umbracoMediaVectorGraphics') {
		return;
	}

	const src = mediaUrl(media.url);
	if (!src) {
		return;
	}

	return {
		src,
		width: media.width ?? undefined,
		height: media.height ?? undefined
	};
}

export function portraitUrl(value: string | IApiMediaWithCropsModelOutput | null | undefined) {
	const src = typeof value === 'string' ? mediaUrl(value) : imageSource(value ?? undefined)?.src;
	return src ?? '/images/pipey.jpg';
}
