import type { ReadonlyURL } from '$app/state';
import type { SkillFilter } from '#lib/server/api/generated/members.ts';

type Option = Pick<SkillFilter, 'name' | 'id'>;

export function selectedSkills(options: Option[], url: ReadonlyURL) {
	const requested = new Set(url.searchParams.getAll('skills').flatMap((value) => value.split(',')));
	return options.map(({ id }) => String(id)).filter((id) => requested.has(id));
}

export function directoryFilters(options: Option[], url: ReadonlyURL) {
	const skills = selectedSkills(options, url);
	const selected = new Set(skills);
	const ids = options.map(({ id }) => String(id));
	const query = new URLSearchParams(url.search);
	query.delete('skill');
	const filters = options.map(({ name, id: value }) => {
		const id = String(value);
		const active = selected.has(id);
		const next = ids.filter((other) => (other === id ? !active : selected.has(other)));
		query.delete('skills');
		if (next.length) query.set('skills', next.join(','));
		return { name, active, href: query.size ? `?${query}` : url.pathname };
	});
	return { skills, filters };
}
