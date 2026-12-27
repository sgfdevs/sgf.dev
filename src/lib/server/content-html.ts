import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { mediaUrl } from './media.ts';

export function contentOptions(cmsOrigin: string, richText = false) {
	return {
		allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
		allowedAttributes: {
			...sanitizeHtml.defaults.allowedAttributes,
			a: [
				...(sanitizeHtml.defaults.allowedAttributes['a'] ?? []),
				{ name: 'data-sveltekit-reload', values: ['true'] }
			]
		},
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
				attribs['data-sveltekit-reload'] = 'true';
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
