import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import type { ApiBlockListModel, IApiElementModel } from './api/generated/delivery.ts';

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

export function renderPageBlocks(blocks: ApiBlockListModel | null | undefined) {
	return (blocks?.items ?? [])
		.map(({ content }) =>
			sanitizeHtml(blockHtml(content), {
				allowedAttributes: {
					a: ['href', 'title', { name: 'target', values: ['_blank'] }],
					ol: ['start'],
					td: ['colspan', 'rowspan'],
					th: ['colspan', 'rowspan', 'scope']
				},
				allowedSchemes: ['https', 'http', 'mailto', 'tel'],
				allowProtocolRelative: false
			})
		)
		.join('\n');
}
