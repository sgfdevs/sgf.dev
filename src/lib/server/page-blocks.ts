import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import type { ApiBlockListModel } from './api/generated/delivery.ts';
import { mediaUrl } from './media.ts';

export function sanitizeContent(html: string, cmsOrigin: string) {
	return sanitizeHtml(html, {
		allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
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
				}
				return { tagName, attribs };
			}
		},
		exclusiveFilter: ({ tag, attribs }) => tag === 'img' && !attribs['src']
	});
}

export function renderMarkdown(source: string | null | undefined, cmsOrigin: string) {
	return sanitizeContent(marked.parse(source ?? '', { async: false }), cmsOrigin);
}

export function renderPageBlocks(blocks: ApiBlockListModel | null | undefined, cmsOrigin: string) {
	return (blocks?.items ?? [])
		.map(({ content }) => {
			if (content.contentType === 'markdown')
				return renderMarkdown(content.properties?.content, cmsOrigin);
			if (content.contentType === 'richTextEditor')
				return sanitizeContent(content.properties?.content?.markup ?? '', cmsOrigin);
			return '';
		})
		.join('\n');
}
