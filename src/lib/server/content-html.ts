import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { mediaUrl } from './media.ts';

export function contentOptions(richText = false) {
	// sanitize-html reports only direct media children, not images inside formatting tags.
	const mediaCountsAtLinkStart: number[] = [];
	let mediaCount = 0;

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
				const src = mediaUrl(attribs['src']);
				return {
					tagName,
					attribs: { ...attribs, src: src ?? '', alt: attribs['alt'] ?? '', loading: 'lazy' }
				};
			},
			a(tagName, attribs) {
				mediaCountsAtLinkStart.push(mediaCount);
				const href = attribs['href'];
				if (href?.startsWith('/media/') || href?.startsWith('media/')) {
					attribs['href'] = mediaUrl(href) ?? '';
				} else if (richText && href !== undefined && !href.trim()) {
					attribs['href'] = '#';
				}
				attribs['data-sveltekit-reload'] = 'true';
				return { tagName, attribs };
			}
		},
		exclusiveFilter({ tag, attribs, text }) {
			if (tag === 'img' && !attribs['src']) {
				return true;
			}
			if (tag === 'img' || tag === 'hr' || tag === 'iframe') {
				mediaCount++;
			}
			if (tag !== 'a') {
				return false;
			}

			const mediaAtStart = mediaCountsAtLinkStart.pop();
			const href = attribs['href'];
			if (richText && href?.trim() === '#') {
				return 'excludeTag';
			}

			const hasText = /[^\s\u200B]/u.test(text);
			const empty = !hasText && mediaCount === mediaAtStart;
			if (empty && href !== undefined && !attribs['name']) {
				return 'excludeTag';
			}
			return false;
		}
	} satisfies sanitizeHtml.IOptions;
}

export function sanitizeContent(html: string, richText = false) {
	return sanitizeHtml(html, contentOptions(richText));
}

export function renderMarkdown(source: string | null | undefined) {
	return sanitizeContent(marked.parse(source ?? '', { async: false }));
}
