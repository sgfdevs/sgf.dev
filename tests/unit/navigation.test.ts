import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { navigation } from '#lib/server/navigation.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

test('uses published routes and skips broken links and empty dropdowns', () => {
	const { main, footer } = navigation({
		mainNavigation: {
			items: [
				{
					content: {
						id: 'menu',
						contentType: 'navigationDropdown',
						properties: {
							label: 'About',
							links: [
								{ linkType: 'Content', title: 'Unpublished', route: null },
								{ linkType: 'External', url: 'javascript:alert(1)' },
								{ linkType: 'External', url: 'https:example.org' },
								{ linkType: 'External', url: 'https:/example.org' },
								{ linkType: 'External', url: 'https:///example.org' }
							]
						}
					},
					settings: null
				},
				{
					content: {
						id: 'link',
						contentType: 'navigationLink',
						properties: {
							link: [
								{
									linkType: 'Content',
									title: 'Groups',
									route: { path: '/chapters/', startItem: { id: 'root', path: 'home' } },
									queryString: '?topic=web#events'
								}
							]
						}
					},
					settings: null
				}
			]
		},
		footerLinks: [
			{ linkType: 'External', url: '//example.org' },
			{ linkType: 'External', url: 'http:/example.org' },
			{ linkType: 'External', url: '/groups/\t' },
			{ linkType: 'External', url: ' /groups/' },
			{ linkType: 'External', url: '?', title: ' Reset ' },
			{ linkType: 'External', title: 'News', url: 'https://example.org', target: '_blank' }
		]
	});

	assert.deepEqual(main, [
		{ label: 'Groups', href: '/chapters/?topic=web#events', newTab: false, external: false }
	]);
	assert.deepEqual(footer, [
		{ label: ' Reset ', href: '?', newTab: false, external: true },
		{ label: 'News', href: 'https://example.org', newTab: true, external: true }
	]);
});
