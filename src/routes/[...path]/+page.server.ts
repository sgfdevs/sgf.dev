import { MEDIA_URL } from '$app/env/private';
import { error, redirect } from '@sveltejs/kit';
import { getPageByPath } from '#lib/server/api/content.ts';
import { imageSource } from '#lib/server/media.ts';
import { renderPageBlocks } from '#lib/server/page-blocks.ts';
import type { PageServerLoad } from './$types';

export const trailingSlash = 'ignore';

export const load = (async ({ url }) => {
	const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
	if (path.includes('//')) error(404);

	const result = await getPageByPath(path, {
		fields: 'properties[titleTag,description,OgImage,blocks,image]'
	}).catch((cause: unknown) => {
		if (cause instanceof SyntaxError) error(502, 'Invalid CMS response');
		if (cause instanceof TypeError || cause instanceof DOMException) {
			error(503, 'Content is temporarily unavailable');
		}
		throw cause;
	});

	if ([401, 403, 404].includes(result.status)) error(404);
	if (result.status !== 200) error(503, 'Content is temporarily unavailable');

	const page = result.data;
	if (!page?.route?.path || !page.name) error(502, 'Invalid CMS response');
	if (page.route.path !== path) error(404);

	let meta;
	switch (page.contentType) {
		case 'page':
		case 'about':
		case 'directory':
		case 'memberProfile':
			meta = page.properties;
			break;
		case 'home':
		case 'leadership':
		case 'groups':
		case 'group':
		case 'company':
		case 'jobs':
		case 'job':
			break;
		default:
			error(404);
	}

	if (url.pathname !== path) redirect(308, path + url.search);

	const title =
		page.contentType === 'home' ? 'Springfield Devs' : `Springfield Devs - ${page.name}`;
	return {
		contentType: page.contentType,
		name: page.name,
		title: meta?.titleTag || title,
		description: meta?.description,
		socialImage: imageSource(meta?.OgImage?.[0], MEDIA_URL)?.src,
		logo:
			page.contentType === 'company' ? imageSource(page.properties?.image?.[0], MEDIA_URL) : null,
		body: page.contentType === 'page' ? renderPageBlocks(page.properties?.blocks, MEDIA_URL) : null
	};
}) satisfies PageServerLoad;
