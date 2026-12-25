import { CMS_URL } from '$app/env/private';
import { error, redirect } from '@sveltejs/kit';
import { getPageByPath, handleContentError } from '#lib/server/api/content.ts';
import { imageSource } from '#lib/server/media.ts';
import { renderPageBlocks } from '#lib/server/page-blocks.ts';
import type { PageServerLoad } from './$types';

export const trailingSlash = 'ignore';

export const load = (async ({ url }) => {
	const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
	if (path.includes('//')) error(404);

	const result = await getPageByPath(path, {
		fields: 'properties[titleTag,description,OgImage,blocks,image]'
	}).catch(handleContentError);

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

	return {
		contentType: page.contentType,
		name: page.name,
		titleTag: meta?.titleTag?.trim(),
		description: meta?.description?.trim(),
		socialImage: imageSource(meta?.OgImage?.[0], CMS_URL)?.src,
		logo: page.contentType === 'company' ? imageSource(page.properties?.image?.[0], CMS_URL) : null,
		body: page.contentType === 'page' ? renderPageBlocks(page.properties?.blocks, CMS_URL) : null
	};
}) satisfies PageServerLoad;
