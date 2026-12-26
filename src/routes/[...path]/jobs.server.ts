import { error } from '@sveltejs/kit';
import type { IApiContentModel } from '#lib/server/api/generated/delivery.ts';
import { validLink } from '#lib/server/navigation.ts';

function parentPath(path: string) {
	return path.replace(/\/[^/]+\/?$/, '');
}

export function jobListing(items: IApiContentModel[]) {
	const folders = new Map<string, number>();
	const companies = new Map<string, { name?: string | null; order: number }>();
	for (const item of items) {
		const path = item.route.path?.replace(/\/$/, '');
		if (!path) continue;
		if (item.contentType === 'companies') folders.set(path, folders.size);
		if (item.contentType === 'company')
			companies.set(path, { name: item.name, order: companies.size });
	}

	const jobs = [];
	for (const job of items) {
		if (job.contentType !== 'job') continue;
		const { path, queryString } = job.route;
		if (!job.name || !path?.startsWith('/')) error(502, 'Invalid CMS response');
		const href = path + (queryString ?? '');
		if (!validLink(href)) error(502, 'Invalid CMS response');
		const parent = parentPath(path);
		const company = companies.get(parent);
		jobs.push({
			folderOrder: folders.get(parentPath(parent)) ?? folders.size,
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
	return jobs
		.sort((a, b) => a.folderOrder - b.folderOrder || a.companyOrder - b.companyOrder)
		.map(({ row }) => row);
}
