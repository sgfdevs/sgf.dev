import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import type { ImageMediaWithCropsModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { sanitizeContent } from '#lib/server/content-html.ts';
import { companyFeature } from '#lib/server/pages/company-feature.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

const image: ImageMediaWithCropsModelOutput = {
	id: 'feature',
	name: 'Feature',
	mediaType: 'Image',
	url: '/media/feature.jpg',
	width: 640,
	height: 480,
	properties: {}
};

test('keeps YouTube player attributes and safe permissions only in company features', () => {
	const featuredEmbed = `<iframe width="560" height="315" src="https://www.youtube.com/embed/abc-123_X?si=test&amp;start=30"
		title="Company video" frameborder="0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"
		allow="autoplay; camera; microphone *; encrypted-media; picture-in-picture" allowfullscreen
		srcdoc="unsafe" style="display:none" onload="unsafe()">unsafe</iframe><script>unsafe()</script>`;

	const feature = companyFeature({ featuredEmbed, featuredImage: [image] });
	assert.equal(feature.featuredImage, undefined);
	assert.equal(
		feature.embed,
		'<iframe width="560" height="315" src="https://www.youtube.com/embed/abc-123_X?si=test&amp;start=30" ' +
			'title="Company video" frameborder="0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" ' +
			'allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'
	);
	assert.doesNotMatch(sanitizeContent(featuredEmbed), /iframe/);
});

test('keeps privacy-enhanced YouTube and Vimeo players inside responsive embed wrappers', () => {
	for (const src of [
		'https://www.youtube-nocookie.com/embed/abc123',
		'https://player.vimeo.com/video/123456?h=abc&amp;autoplay=0#t=30s'
	]) {
		const featuredEmbed = `<div style="position:relative"><iframe src="${src}"></iframe></div><script src="https://player.vimeo.com/api/player.js"></script>`;
		const feature = companyFeature({ featuredEmbed });
		assert.equal(feature.embed, `<div><iframe src="${src}"></iframe></div>`);
	}
});

test('keeps links around approved players and unwraps links left empty by rejected players', () => {
	const player = '<iframe src="https://player.vimeo.com/video/123"></iframe>';
	const featuredEmbed =
		`<a href="/watch/"><div>${player}</div></a>` +
		'<a href="/removed/"><em><iframe src="https://example.org/">unsafe</iframe></em></a>';

	assert.equal(
		companyFeature({ featuredEmbed }).embed,
		`<a href="/watch/" data-sveltekit-reload="true"><div>${player}</div></a><em></em>`
	);
});

test('uses the featured image for an empty embed or a rejected player in an empty wrapper', () => {
	const rejected = [
		'http://www.youtube.com/embed/abc',
		'//www.youtube.com/embed/abc',
		'/embed/abc',
		'https://youtube.com.example.org/embed/abc',
		'https://user@www.youtube.com/embed/abc',
		'https://www.youtube.com:8080/embed/abc',
		'https://www.youtube.com/watch?v=abc',
		'https://www.youtube.com/embed/abc/../next/path',
		'https://vimeo.com/video/123',
		'https://player.vimeo.com/video/not-a-number',
		'javascript:unsafe()',
		'data:text/html,unsafe'
	];
	for (const featuredEmbed of [
		null,
		'  ',
		'<p>&nbsp;</p><script>unsafe()</script>',
		'<iframe srcdoc="unsafe"></iframe>',
		...rejected.map((src) => `<div><iframe src="${src}">unsafe</iframe></div>`)
	]) {
		const feature = companyFeature({ featuredEmbed, featuredImage: [image] });
		assert.equal(feature.embed, '', String(featuredEmbed));
		assert.equal(
			feature.featuredImage?.src,
			'https://cms.example.org/media/feature.jpg',
			String(featuredEmbed)
		);
	}
});

test('retains safe company markup and resolves media without a player', () => {
	const featuredEmbed =
		'<h2>Team</h2><a href="/team/"><img src="/media/team.jpg" onerror="unsafe()"></a>';
	const feature = companyFeature({ featuredEmbed, featuredImage: [image] });
	assert.equal(feature.featuredImage, undefined);
	assert.equal(feature.embed, sanitizeContent(featuredEmbed));
});
