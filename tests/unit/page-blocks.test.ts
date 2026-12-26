import assert from 'node:assert/strict';
import test from 'node:test';
import { renderPageBlocks, sanitizeContent } from '#lib/server/page-blocks.ts';

const cmsOrigin = 'http://127.0.0.1:15084';

test('keeps safe company embed markup without frames, scripts or event handlers', () => {
	const html = sanitizeContent(
		'<iframe src="https://example.org"></iframe><script>bad()</script><img src="/media/feature.jpg" onerror="bad()">',
		cmsOrigin
	);
	assert.match(html, /src="http:\/\/127\.0\.0\.1:15084\/media\/feature.jpg"/);
	assert.doesNotMatch(html, /iframe|script|onerror|bad\(/);
});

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
		cmsOrigin
	);

	assert.match(
		html,
		/<strong>Welcome<\/strong> <a href="\/about\/">About<\/a>.*<p>Read <a>more<\/a>\.<\/p>/s
	);
	assert.doesNotMatch(html, /script|onclick|alert/);
});

test('resolves relative media against the CMS and preserves signed CDN URLs', () => {
	const content = [
		'![Logo](/media/site/logo.svg)',
		'[Brochure](media/site/document.pdf)',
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
		cmsOrigin
	);

	assert.ok(html.includes('src="http://127.0.0.1:15084/media/site/logo.svg"'));
	assert.ok(html.includes('alt="Logo"'));
	assert.ok(html.includes('loading="lazy"'));
	assert.ok(html.includes('href="http://127.0.0.1:15084/media/site/document.pdf"'));
	assert.ok(
		html.includes('src="https://cdn.example.org/photo.jpg?width=600&amp;signature=abc%2B123"')
	);
	assert.equal(html.match(/<img /g)?.length, 2);
	assert.doesNotMatch(html, /onerror|unsafe/);
});
