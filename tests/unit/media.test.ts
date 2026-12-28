import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import { portraitUrl } from '#lib/server/media.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

const guestMedia = { id: 'guest', name: 'Guest', properties: {} };

test('resolves member and guest portraits without changing signed URLs', () => {
	const path = '/media/member.jpg?width=500&signature=ab%2Bcd';
	const signed = 'https://cdn.example.org/guest.svg?token=a%2Fb&expires=123';
	assert.equal(portraitUrl(path), `https://cms.example.org${path}`);
	assert.equal(portraitUrl(signed), signed);
	assert.equal(
		portraitUrl({ ...guestMedia, mediaType: 'umbracoMediaVectorGraphics', url: signed }),
		signed
	);
});

test('uses Pipey for missing or unusable portraits', () => {
	const fallback = '/images/pipey.jpg';
	assert.equal(portraitUrl(null), fallback);
	assert.equal(portraitUrl(''), fallback);
	assert.equal(portraitUrl('//cdn.example.org/portrait.jpg'), fallback);
	assert.equal(
		portraitUrl({ ...guestMedia, mediaType: 'Image', url: 'javascript:bad()' }),
		fallback
	);
	assert.equal(portraitUrl({ ...guestMedia, mediaType: 'File', url: '/media/bio.pdf' }), fallback);
});
