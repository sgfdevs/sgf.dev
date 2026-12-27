import sanitizeHtml from 'sanitize-html';
import type { CompanyContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { contentOptions } from '#lib/server/content-html.ts';
import { imageSource } from '#lib/server/media.ts';

const videoPermissions = new Set([
	'accelerometer',
	'autoplay',
	'clipboard-write',
	'encrypted-media',
	'fullscreen',
	'gyroscope',
	'picture-in-picture',
	'web-share'
]);

function isVideoPlayer(src?: string) {
	if (!src?.startsWith('https://')) {
		return false;
	}
	const url = URL.parse(src);
	if (!url || url.username || url.password || url.port) {
		return false;
	}

	switch (url.hostname) {
		case 'youtube.com':
		case 'www.youtube.com':
		case 'youtube-nocookie.com':
		case 'www.youtube-nocookie.com':
			return /^\/embed\/[\w-]+\/?$/.test(url.pathname);
		case 'player.vimeo.com':
			return /^\/video\/\d+\/?$/.test(url.pathname);
		default:
			return false;
	}
}

export function companyFeature(
	company: CompanyContentModelOutput['properties'],
	cmsOrigin: string
) {
	const content = contentOptions(cmsOrigin);
	let hasContent = false;
	const html = sanitizeHtml(company?.featuredEmbed ?? '', {
		...content,
		allowedTags: [...content.allowedTags, 'iframe'],
		allowedAttributes: {
			...sanitizeHtml.defaults.allowedAttributes,
			iframe: [
				'src',
				'title',
				'width',
				'height',
				'frameborder',
				'allowfullscreen',
				'allow',
				'loading',
				{
					name: 'referrerpolicy',
					values: ['strict-origin-when-cross-origin', 'strict-origin', 'no-referrer']
				}
			]
		},
		transformTags: {
			...content.transformTags,
			iframe(tagName, attribs) {
				const allow = (attribs['allow'] ?? '')
					.split(';')
					.map((permission) => permission.trim())
					.filter((permission) => videoPermissions.has(permission))
					.join('; ');
				return { tagName, attribs: { ...attribs, allow } };
			}
		},
		exclusiveFilter(frame) {
			if (content.exclusiveFilter(frame)) {
				return true;
			}
			if (frame.tag === 'iframe' && !isVideoPlayer(frame.attribs['src'])) {
				return true;
			}
			if (frame.tag === 'iframe' || frame.tag === 'img') {
				hasContent = true;
			}
			return false;
		},
		textFilter(text, tag) {
			if (tag === 'iframe') {
				return '';
			}
			if (text.trim()) {
				hasContent = true;
			}
			return text;
		}
	});

	const embed = hasContent ? html : '';
	return {
		embed,
		featuredImage: embed ? undefined : imageSource(company?.featuredImage?.[0], cmsOrigin)
	};
}
