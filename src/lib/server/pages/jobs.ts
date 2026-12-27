import { error } from '@sveltejs/kit';
import type { IApiContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';
import { validLink } from '#lib/server/navigation.ts';
import { companiesInOrder, parentPath } from './companies.ts';

export type JobsData = ReturnType<typeof jobListing>;

export function jobListing(items: IApiContentModelOutput[]) {
	const companies = new Map<string, { name?: string | null; order: number }>();
	for (const company of companiesInOrder(items)) {
		const path = company.route.path?.replace(/\/$/, '');
		if (path) {
			companies.set(path, { name: company.name, order: companies.size });
		}
	}

	const jobs = [];
	for (const job of items) {
		if (job.contentType !== 'job') {
			continue;
		}
		const { path, queryString } = job.route;
		if (!job.name || !path?.startsWith('/')) {
			error(502, 'Invalid CMS response');
		}
		const href = path + (queryString ?? '');
		if (!validLink(href)) {
			error(502, 'Invalid CMS response');
		}
		const company = companies.get(parentPath(path));
		jobs.push({
			companyOrder: company?.order ?? companies.size,
			row: {
				href,
				name: job.name,
				company: company?.name,
				location: job.properties?.location,
				employmentType: job.properties?.employmentType,
				posted: Temporal.PlainDate.from(job.createDate).toLocaleString('en-US', {
					dateStyle: 'long'
				}),
				compensation: job.properties?.compensation
			}
		});
	}
	return jobs.sort((a, b) => a.companyOrder - b.companyOrder).map(({ row }) => row);
}
