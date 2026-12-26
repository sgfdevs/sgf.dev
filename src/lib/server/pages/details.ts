import { CMS_URL } from '$app/env/private';
import { getCollection } from '#lib/server/api/content.ts';
import type { CompanyContentModel, JobContentModel } from '#lib/server/api/generated/delivery.ts';
import { imageSource } from '#lib/server/media.ts';
import { validLink } from '#lib/server/navigation.ts';
import { renderMarkdown, sanitizeContent } from '#lib/server/page-blocks.ts';
import { jobListing } from './jobs.ts';
import { skills } from './skills.ts';

function link(url?: string | null) {
	return url && validLink(url) ? url : undefined;
}

export type CompanyData = Awaited<ReturnType<typeof loadCompany>>;

export async function loadCompany(page: CompanyContentModel) {
	const company = page.properties;
	const directories = company?.skillTags?.length
		? await getCollection({
				fetch: `children:${page.route.startItem.id}`,
				fields: 'route',
				filter: ['contentType:directory']
			})
		: undefined;
	return {
		headline: company?.headline,
		logo: imageSource(company?.image?.[0], CMS_URL),
		embed: sanitizeContent(company?.featuredEmbed ?? '', CMS_URL),
		featuredImage: company?.featuredEmbed
			? undefined
			: imageSource(company?.featuredImage?.[0], CMS_URL),
		website: link(company?.websiteUrl),
		twitter: link(company?.twitterUrl),
		linkedIn: link(company?.linkedInUrl),
		facebook: link(company?.facebookUrl),
		instagram: link(company?.instagramUrl),
		foundingSponsor: company?.isFoundingSponsor,
		location: company?.location,
		biography: renderMarkdown(company?.aboutText, CMS_URL),
		skills: skills(company?.skillTags, directories?.length === 1 ? directories[0].route : undefined)
	};
}

export async function loadJobs(homeId: string) {
	const items = await getCollection({
		fetch: `descendants:${homeId}`,
		filter: ['contentType:companies,company,job'],
		fields: 'properties[location,employmentType,compensation]'
	});
	return jobListing(items);
}

export type JobData = Awaited<ReturnType<typeof loadJob>>;

export async function loadJob(page: JobContentModel) {
	const [parent] = await getCollection({
		fetch: `ancestors:${page.id}`,
		fields: 'name,route',
		sort: ['level:desc']
	});
	const job = page.properties;
	return {
		company: parent?.contentType === 'company' ? parent.name : undefined,
		name: page.name,
		location: job?.location,
		employmentType: job?.employmentType,
		compensation: job?.compensation,
		description: sanitizeContent(job?.jobDescription?.markup ?? '', CMS_URL),
		applyUrl: link(job?.applyURL),
		skills: skills(job?.skillTags)
	};
}
