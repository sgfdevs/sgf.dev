import assert from 'node:assert/strict';
import test from 'node:test';
import { renderPageBlocks } from '#lib/server/page-blocks.ts';

test('renders Markdown and rich text in editorial order without running embedded HTML', () => {
	const html = renderPageBlocks(
		{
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
		},
		'https://media.example.org'
	);

	assert.match(
		html,
		/<strong>Welcome<\/strong> <a href="\/about\/">About<\/a>.*<p>Read <a>more<\/a>\.<\/p>/s
	);
	assert.doesNotMatch(html, /script|onclick|alert/);
});

test('uses the public origin for media and preserves signed image URLs', () => {
	const content = [
		'![Logo](/media/site/logo.svg)',
		'[Brochure](/media/site/document.pdf)',
		'![Photo](https://cdn.example.org/photo.jpg?width=600&signature=abc%2B123)',
		'<img src="data:text/html,unsafe" onerror="alert(1)">'
	].join('\n\n');

	const html = renderPageBlocks(
		{
			items: [
				{
					content: { id: 'images', contentType: 'markdown', properties: { content } },
					settings: null
				}
			]
		},
		'https://media.example.org'
	);

	assert.ok(html.includes('src="https://media.example.org/media/site/logo.svg"'));
	assert.ok(html.includes('alt="Logo"'));
	assert.ok(html.includes('loading="lazy"'));
	assert.ok(html.includes('href="https://media.example.org/media/site/document.pdf"'));
	assert.ok(
		html.includes('src="https://cdn.example.org/photo.jpg?width=600&amp;signature=abc%2B123"')
	);
	assert.equal(html.match(/<img /g)?.length, 2);
	assert.doesNotMatch(html, /onerror|unsafe/);
});
