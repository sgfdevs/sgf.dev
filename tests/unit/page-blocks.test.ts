import assert from 'node:assert/strict';
import test from 'node:test';
import { renderPageBlocks } from '#lib/server/page-blocks.ts';

test('renders Markdown and rich text in editorial order without running embedded HTML', () => {
	const html = renderPageBlocks({
		items: [
			{
				content: {
					id: 'first',
					contentType: 'markdown',
					properties: { content: '**Welcome** [About](/about/)\n\n<script>alert(1)</script>' }
				},
				settings: null
			},
			{
				content: {
					id: 'second',
					contentType: 'richTextEditor',
					properties: {
						content: {
							markup: '<p onclick="alert(2)">Read <a href="javascript:alert(3)">more</a>.</p>',
							blocks: []
						}
					}
				},
				settings: null
			}
		]
	});

	assert.match(
		html,
		/<strong>Welcome<\/strong> <a href="\/about\/">About<\/a>.*<p>Read <a>more<\/a>\.<\/p>/s
	);
	assert.doesNotMatch(html, /script|onclick|alert/);
});
