import type { MemberCardData } from '#lib/server/pages/directory.ts';
import bighead from './bighead.svg?url';
import dinesh from './dinesh.svg?url';
import erlich from './erlich.svg?url';
import gilfoyle from './gilfoyle.svg?url';
import jared from './jared.svg?url';
import jianyang from './jianyang.svg?url';
import monica from './monica.svg?url';
import richardPortrait from './richard.svg?url';
import russ from './russ.svg?url';

export const richard: MemberCardData = {
	name: 'Richard Hendricks',
	location: 'Springfield, MO',
	image: richardPortrait,
	tags: ['Mentor'],
	href: '#richard'
};

export const members: MemberCardData[] = [
	{
		name: 'Erlich Bachman',
		location: 'Springfield, MO',
		image: erlich,
		tags: ['Mentor'],
		href: undefined
	},
	richard,
	{
		name: 'Dinesh Chugtai',
		location: 'Springfield, MO',
		image: dinesh,
		tags: ['Volunteer'],
		href: '#dinesh'
	},
	{
		name: 'Bertram Gilfoyle',
		location: 'Springfield, MO',
		image: gilfoyle,
		tags: ['Volunteer'],
		href: '#gilfoyle'
	},
	{
		name: 'Jared Dunn',
		location: 'Springfield, MO',
		image: jared,
		tags: ['Mentor'],
		href: '#jared'
	},
	{
		name: 'Monica Hall',
		location: 'Springfield, MO',
		image: monica,
		tags: ['Mentor'],
		href: '#monica'
	},
	{
		name: 'Nelson Bighetti',
		location: 'Springfield, MO',
		image: bighead,
		tags: ['Volunteer'],
		href: '#bighead'
	},
	{
		name: 'Jian Yang',
		location: 'Springfield, MO',
		image: jianyang,
		tags: ['Volunteer'],
		href: '#jianyang'
	},
	{
		name: 'Russ Hanneman',
		location: 'Springfield, MO',
		image: russ,
		tags: ['Mentor'],
		href: '#russ'
	}
];
