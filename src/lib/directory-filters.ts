import type { ReadonlyURL } from '$app/state';
import type { SkillFilterOutput } from '#lib/server/api/generated/members.schemas.ts';

export function selectedSkills(options: SkillFilterOutput[], url: ReadonlyURL) {
	const requested = new Set(url.searchParams.getAll('skills').flatMap((value) => value.split(',')));
	return options.map(({ id }) => String(id)).filter((id) => requested.has(id));
}

export function directoryFilters(options: SkillFilterOutput[], url: ReadonlyURL) {
	const skills = selectedSkills(options, url);
	const selected = new Set(skills);
	const ids = options.map(({ id }) => String(id));
	const baseParams = new URLSearchParams(url.search);
	baseParams.delete('skill');
	baseParams.delete('skills');

	const filters = options.map(({ name, id: value }) => {
		const id = String(value);
		const active = selected.has(id);
		const nextSkillIds = ids.filter((optionId) => {
			if (optionId === id) {
				return !active;
			}
			return selected.has(optionId);
		});

		const query = new URLSearchParams(baseParams);
		if (nextSkillIds.length) {
			query.set('skills', nextSkillIds.join(','));
		}
		return { name, active, href: query.size ? `?${query}` : url.pathname };
	});
	return { skills, filters };
}
