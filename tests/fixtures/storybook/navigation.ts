import type { MenuItem } from '#lib/server/navigation.ts';

export const links: MenuItem[] = [
	{
		id: 'about',
		label: 'About',
		children: [
			{ label: 'Springfield Devs', href: '#springfield-devs', newTab: false, external: false },
			{ label: 'Method Conference', href: '#method', newTab: true, external: true },
			{ label: 'Leadership', href: '#leadership', newTab: false, external: false },
			{ label: 'Code of Conduct', href: '#conduct', newTab: false, external: false },
			{ label: 'Sponsorship', href: '#sponsorship', newTab: false, external: false },
			{ label: 'Volunteer to Speak', href: '#speak', newTab: true, external: true }
		]
	},
	{ label: 'Groups', href: '#groups', newTab: false, external: false },
	{ label: 'Directory', href: '#directory', newTab: false, external: false },
	{ label: 'Archives', href: '#archives', newTab: true, external: true },
	{ label: 'Events', href: '#events', newTab: true, external: true }
];
