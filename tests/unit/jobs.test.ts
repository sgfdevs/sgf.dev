import assert from 'node:assert/strict';
import { test, vi } from 'vitest';
import type { IApiContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { jobListing } from '#lib/server/pages/jobs.ts';

vi.mock('$app/env/private', () => ({ CMS_URL: 'https://cms.example.org' }));

function item(
	contentType: 'companies' | 'company' | 'job',
	path: string,
	name: string
): IApiContentModelOutput {
	return {
		contentType,
		name,
		id: path,
		createDate: '2026-01-02T00:01:00',
		updateDate: '',
		route: { path, startItem: { id: 'site', path: null } },
		properties: {}
	};
}

test('restores tree order from interleaved sibling sort orders and uses published company names', () => {
	const jobs = jobListing([
		item('job', '/b/acme/one/', 'One'),
		item('company', '/b/acme', 'Acme West'),
		item('company', '/a/acme/', 'Acme East'),
		item('job', '/a/other/two/', 'Two'),
		item('job', '/a/acme/three/', 'Three'),
		item('company', '/a/other/', 'Other'),
		item('job', '/a/acme/four/', 'Four'),
		item('companies', '/a/', 'First'),
		item('companies', '/b/', 'Second')
	]);
	assert.deepEqual(
		jobs.map(({ name, company }) => [name, company]),
		[
			['Three', 'Acme East'],
			['Four', 'Acme East'],
			['Two', 'Other'],
			['One', 'Acme West']
		]
	);
});

test('retains the CMS date and query string when a job has no company', () => {
	const job = item('job', '/careers/opening/', 'Opening');
	job.route.queryString = '?ref=board';
	const [row] = jobListing([job]);
	assert.equal(row.company, undefined);
	assert.equal(row.href, '/careers/opening/?ref=board');
	assert.equal(row.posted, 'January 2, 2026');
});

test('distinguishes an empty listing from a job with an invalid route', () => {
	assert.deepEqual(jobListing([]), []);
	assert.throws(() => jobListing([item('job', '//example.org/', 'Opening')]), { status: 502 });
});
