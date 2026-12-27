import { json } from '@sveltejs/kit';
import { ZodError } from 'zod';
import { accountClient, hasMemberCookie } from '#lib/server/api/account.ts';
import type { RequestHandler } from './$types';

const maxImageSize = 10 * 1024 * 1024;
const headers = { 'cache-control': 'no-store' };

function rejected(status: number) {
	return new Response(null, { status, headers });
}

export const POST: RequestHandler = async (event) => {
	const { request, url } = event;
	const token = request.headers.get('RequestVerificationToken');
	if (request.headers.get('origin') !== url.origin || !token) {
		return rejected(403);
	}
	const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
	if (contentType !== 'multipart/form-data') {
		return rejected(415);
	}
	if (!hasMemberCookie(event.cookies)) {
		return rejected(401);
	}

	const form = await request.formData().catch(() => null);
	const images = form?.getAll('image');
	const image = images?.[0];
	if (images?.length !== 1 || !(image instanceof File) || !image.size) {
		return rejected(400);
	}
	if (image.size > maxImageSize) {
		return rejected(413);
	}
	if (!['image/png', 'image/jpeg', 'image/gif'].includes(image.type)) {
		return rejected(415);
	}

	let result;
	try {
		result = await accountClient(event).postApiAccountImage(
			{ image },
			{ headers: { RequestVerificationToken: token } }
		);
	} catch (cause) {
		return rejected(cause instanceof ZodError ? 502 : 503);
	}
	if (result.status !== 200) {
		if ([400, 401, 403, 413, 415].includes(result.status)) {
			return rejected(result.status);
		}
		return rejected(503);
	}

	const { imageToken } = result.data;
	if (!imageToken.trim() || imageToken.length > 1024) {
		return rejected(502);
	}
	return json({ imageToken }, { headers });
};
