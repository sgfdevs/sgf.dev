import { expect, test as base } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import { cmsReply } from './cms.ts';

export { expect };

const host = '127.0.0.1';

type Application = { origin: string; unexpected: string[] };

async function listeningOrigin(stdout: Readable) {
	const lines = createInterface({ input: stdout, signal: AbortSignal.timeout(10_000) });
	for await (const line of lines) {
		const origin = line.match(/^Listening on (http:\/\/127\.0\.0\.1:\d+)$/)?.[1];
		if (origin) {
			return origin;
		}
	}
	throw new Error('The built SvelteKit server did not start on loopback');
}

export const test = base.extend<
	{},
	{ app: Application; serverOrigin: string | undefined; cmsOffline: boolean }
>({
	serverOrigin: [undefined, { scope: 'worker', option: true }],
	cmsOffline: [false, { scope: 'worker', option: true }],
	app: [
		async ({ serverOrigin, cmsOffline }, use) => {
			const unexpected: string[] = [];
			await using cms = createServer(async (request, response) => {
				if (cmsOffline) {
					response.writeHead(503).end();
					return;
				}

				try {
					const reply = await cmsReply(request);
					if (reply) {
						response.writeHead(reply.status, Object.fromEntries(reply.headers));
						response.end(await reply.text());
						return;
					}
					unexpected.push(`${request.method} ${request.url}`);
				} catch (error) {
					unexpected.push(`${request.method} ${request.url}: ${error}`);
				}
				response.writeHead(500).end();
			});

			cms.listen(0, host);
			await once(cms, 'listening');
			const address = cms.address();
			if (!address || typeof address === 'string') {
				throw new Error('Expected the CMS to listen on a loopback port');
			}

			const app = spawn(process.execPath, ['--env-file=server-defaults.env', 'build'], {
				env: {
					ORIGIN: serverOrigin,
					CMS_URL: `http://${host}:${address.port}`,
					CMS_BACKOFFICE_URL: 'https://editors.example.test/umbraco/',
					HOST: host,
					NODE_ENV: 'production',
					PORT: '0',
					PROTOCOL_HEADER: 'x-forwarded-proto'
				},
				stdio: ['ignore', 'pipe', 'inherit']
			});
			const closed = once(app, 'close');
			try {
				const origin = await listeningOrigin(app.stdout);
				app.stdout.resume();
				await use({ origin, unexpected });
			} finally {
				app.kill();
				await closed;
			}
		},
		{ scope: 'worker', timeout: 30_000 }
	],
	baseURL: async ({ app }, use) => {
		await use(app.origin);
		expect(app.unexpected, 'Unexpected CMS requests').toEqual([]);
	},
	page: async ({ page, baseURL }, use) => {
		const blocked: string[] = [];
		await page.context().route(
			(url) => url.origin !== baseURL,
			async (route) => {
				blocked.push(route.request().url());
				await route.abort();
			}
		);
		await use(page);
		expect(blocked, 'Unexpected browser requests').toEqual([]);
	}
});
