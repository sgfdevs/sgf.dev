import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import type { ApiBlockListModel, IApiElementModel } from './api/generated/delivery.ts';
import { mediaUrl } from './media.ts';

function blockHtml(block: IApiElementModel) {
	switch (block.contentType) {
		case 'markdown':
			return marked.parse(block.properties?.content ?? '', { async: false });
		case 'richTextEditor':
			return block.properties?.content?.markup ?? '';
		default:
			return '';
	}
}

export function renderPageBlocks(blocks: ApiBlockListModel | null | undefined, cmsOrigin: string) {
	const options: sanitizeHtml.IOptions = {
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
	};

	return (blocks?.items ?? [])
		.map(({ content }) => sanitizeHtml(blockHtml(content), options))
		.join('\n');
}
