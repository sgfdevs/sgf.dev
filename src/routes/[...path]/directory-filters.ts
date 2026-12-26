import type { SkillFilter } from '#lib/server/api/generated/members.ts';

export function directoryFilters(options: SkillFilter[], url: URL) {
	const requested = new Set(url.searchParams.getAll('skills').flatMap((value) => value.split(',')));
	const ids = options.map(({ id }) => String(id));
	const skills = ids.filter((id) => requested.has(id));
	const query = new URLSearchParams(url.searchParams);
	query.delete('skill');
	const filters = options.map(({ name, id: value }) => {
		const id = String(value);
		const active = requested.has(id);
		const next = ids.filter((other) => (other === id ? !active : requested.has(other)));
		query.delete('skills');
		if (next.length) query.set('skills', next.join(','));
		return { name, active, href: query.size ? `?${query}` : url.pathname };
	});
	return { skills, filters };
}
