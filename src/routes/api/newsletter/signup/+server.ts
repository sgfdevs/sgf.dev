import {
	confirmation,
	signupAcceptedHeader,
	signupError,
	validNewsletterEmail
} from '#lib/newsletter.ts';
import { members } from '#lib/server/api/client.ts';
import type { RequestEvent } from './$types';

function reply(status: number) {
	const accepted = status === 200;
	return new Response(accepted ? confirmation : signupError, {
		status,
		headers: { 'Cache-Control': 'no-store', [signupAcceptedHeader]: String(accepted) }
	});
}

export async function POST({ request, url }: Pick<RequestEvent, 'request' | 'url'>) {
	if (request.headers.get('origin') !== url.origin) {
		return reply(403);
	}

	const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
	if (contentType !== 'application/x-www-form-urlencoded') {
		return reply(415);
	}

	let form: FormData;
	try {
		form = await request.formData();
	} catch {
		return reply(400);
	}

	const emails = form.getAll('email');
	const email = emails[0];
	if (emails.length !== 1 || typeof email !== 'string' || !validNewsletterEmail(email)) {
		return reply(400);
	}

	if (form.getAll('name').some((name) => name !== '')) {
		return reply(200);
	}

	try {
		const result = await members.postApiNewsletterSignup(
			{ email, name: '' },
			{ credentials: 'omit', cache: 'no-store' }
		);
		const accepted = result.status === 200 && result.data === undefined;
		return reply(accepted ? 200 : 502);
	} catch {
		return reply(502);
	}
}
