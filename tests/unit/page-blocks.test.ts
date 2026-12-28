import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import type {
	ApiLinkModelOutput,
	IApiElementModelOutput
} from '#lib/server/api/generated/delivery.schemas.ts';
import { renderMarkdown, sanitizeContent } from '#lib/server/content-html.ts';
import { renderPageBlocks } from '../../src/routes/[...path]/blocks/page-blocks.server.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'http://127.0.0.1:15084' }));

test('keeps safe company embed markup without frames, scripts or event handlers', () => {
	const html = sanitizeContent(
		'<iframe src="https://example.org"></iframe><script>bad()</script><img src="/media/feature.jpg" onerror="bad()">'
	);
	assert.match(html, /src="http:\/\/127\.0\.0\.1:15084\/media\/feature.jpg"/);
	assert.doesNotMatch(html, /iframe|script|onerror|bad\(/);
});

test('renders Markdown and rich text in editorial order without running embedded HTML', () => {
	const blocks = renderPageBlocks({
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

	assert.deepEqual(
		blocks.map((block) => block.html?.trim()),
		[
			'<p><strong>Welcome</strong> <a href="/about/" data-sveltekit-reload="true">About</a></p>',
			'<p>Read <a data-sveltekit-reload="true">more</a>.</p>'
		]
	);
});

test('resolves relative media against the CMS and preserves signed CDN URLs', () => {
	const content = [
		'![Logo](/media/site/logo.svg)',
		'[Brochure](media/site/document.pdf)',
		'![Photo](https://cdn.example.org/photo.jpg?width=600&signature=abc%2B123)',
		'<img src="data:text/html,unsafe" onerror="alert(1)">'
	].join('\n\n');

	const [block] = renderPageBlocks({
		items: [
			{
				content: { id: 'images', contentType: 'markdown', properties: { content } },
				settings: null
			}
		]
	});

	assert.equal(block?.contentType, 'markdown');
	const html = block.html;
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

test('unwraps empty Markdown links without losing spacing, nested images or text', () => {
	const markdown = [
		'[**![Logo](/media/logo.png)**](/club/)',
		'[**![Missing](/fictional.png)**](/missing/)',
		'Before[ ](/there)after',
		'[**Details**](#details)'
	].join('\n\n');

	assert.equal(
		renderMarkdown(markdown).trim(),
		[
			'<p><a href="/club/" data-sveltekit-reload="true"><strong><img src="http://127.0.0.1:15084/media/logo.png" alt="Logo" loading="lazy" /></strong></a></p>',
			'<p><strong></strong></p>',
			'<p>Before after</p>',
			'<p><a href="#details" data-sveltekit-reload="true"><strong>Details</strong></a></p>'
		].join('\n')
	);
});

test('unwraps zero-width labels without changing the text of meaningful links', () => {
	const html = '<a href="/empty/"> &#8203; </a><a href="/read/">Read\u200bmore</a>';
	assert.equal(
		sanitizeContent(html),
		' \u200b <a href="/read/" data-sveltekit-reload="true">Read\u200bmore</a>'
	);
});

test('a nested empty anchor does not hide media from the enclosing link', () => {
	const markup = '<a href="/outer/"><strong><hr><a href="/inner/"></a></strong></a>';
	assert.equal(
		sanitizeContent(markup),
		'<a href="/outer/" data-sveltekit-reload="true"><strong><hr /></strong></a>'
	);
});

test('preserves named targets and linked rules without retaining unrelated empty links', () => {
	const markup =
		'<a name="details"></a><a name="top" href="#details"></a><a href="/rule/"><hr></a>';
	assert.equal(
		sanitizeContent(markup),
		'<a name="details" data-sveltekit-reload="true"></a>' +
			'<a name="top" href="#details" data-sveltekit-reload="true"></a>' +
			'<a href="/rule/" data-sveltekit-reload="true"><hr /></a>'
	);
	assert.equal(sanitizeContent('<a href="/empty/"><em> </em></a>'), '<em> </em>');
});

function item(content: IApiElementModelOutput) {
	return { content, settings: null };
}

test('unwraps unresolved rich text links without losing their contents', () => {
	const markup =
		'<a href=""><strong>One</strong></a> <a href=" # ">Two</a> ' +
		'<a href="#three" data-sveltekit-reload="false" data-sveltekit-noscroll="true">Three</a>';
	const text = item({
		id: 'text',
		contentType: 'richTextEditor',
		properties: { content: { markup, blocks: [] } }
	});
	const [block] = renderPageBlocks({ items: [text] });
	assert.equal(
		block?.html,
		'<strong>One</strong> Two <a href="#three" data-sveltekit-reload="true">Three</a>'
	);
});

test('omits unsafe or unresolved buttons even when they have a title', () => {
	const links: ApiLinkModelOutput[] = [
		{ linkType: 'External', url: 'javascript:alert(1)' },
		{ linkType: 'External', url: '//' },
		{ linkType: 'Content', route: null, queryString: '#here' },
		{ linkType: 'Content', route: { path: '#here', startItem: { id: 'root', path: 'home' } } },
		{ linkType: 'Content', route: { path: '?q=1', startItem: { id: 'root', path: 'home' } } }
	];
	for (const link of links) {
		const hero = item({
			id: 'hero',
			contentType: 'hero',
			properties: { button: [{ ...link, title: 'Open' }] }
		});
		const [block] = renderPageBlocks({ items: [hero] });
		assert.equal(block?.contentType, 'hero');
		assert.equal(block.button, undefined);
	}
});

test('preserves hero and card order, resolves published buttons and skips empty blocks', () => {
	const hero = item({
		id: 'hero',
		contentType: 'hero',
		properties: {
			button: [
				{
					linkType: 'Content',
					title: 'More',
					target: '_blank',
					route: { path: '/events/', startItem: { id: 'root', path: 'home' } },
					queryString: '?type=local#today'
				}
			]
		}
	});
	const cards = {
		items: [
			item({
				id: 'one',
				contentType: 'card',
				properties: {
					heading: 'First',
					featured: true,
					button: [{ linkType: 'External', title: 'Top', url: '#top' }]
				}
			}),
			hero,
			item({
				id: 'two',
				contentType: 'card',
				properties: {
					heading: 'Second',
					button: [{ linkType: 'External', title: ' ', url: '/events/' }]
				}
			})
		]
	};
	const items = [
		hero,
		item({ id: 'empty', contentType: 'cardGrid', properties: { cards: { items: [] } } }),
		item({ id: 'missing', contentType: 'richTextEditor', properties: { content: null } }),
		item({ id: 'grid', contentType: 'cardGrid', properties: { cards } })
	];
	const blocks = renderPageBlocks({ items });

	assert.equal(blocks.length, 2);
	assert.equal(blocks[0]?.contentType, 'hero');
	assert.equal(blocks[1]?.contentType, 'cardGrid');
	assert.deepEqual(blocks[0]?.button, {
		href: '/events/?type=local#today',
		label: 'More',
		newTab: true,
		external: false
	});
	const rendered = blocks[1]?.cards;
	assert.deepEqual(
		rendered?.map((card) => card.heading),
		['First', 'Second']
	);
	assert.equal(rendered?.[0]?.featured, true);
	assert.equal(rendered?.[0]?.button?.href, '#top');
	assert.equal(rendered?.[0]?.button?.external, true);
	assert.equal(rendered?.[1]?.button, undefined);
});
