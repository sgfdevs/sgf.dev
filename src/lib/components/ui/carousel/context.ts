import { createContext } from 'svelte';
import type { WithElementRef } from '#lib/utils.ts';
import type {
	EmblaCarouselSvelteType,
	default as emblaCarouselSvelte
} from 'embla-carousel-svelte';
import type { HTMLAttributes } from 'svelte/elements';

type EmblaInit = NonNullable<NonNullable<EmblaCarouselSvelteType['$$_attributes']>['onemblaInit']>;
export type CarouselAPI = Parameters<EmblaInit>[0]['detail'];

type EmblaCarouselConfig = NonNullable<Parameters<typeof emblaCarouselSvelte>[1]>;

export type CarouselOptions = EmblaCarouselConfig['options'];
export type CarouselPlugins = EmblaCarouselConfig['plugins'];

export type CarouselProps = {
	opts?: CarouselOptions;
	plugins?: CarouselPlugins;
	setApi?: (api: CarouselAPI | undefined) => void;
	orientation?: 'horizontal' | 'vertical';
} & WithElementRef<HTMLAttributes<HTMLDivElement>>;

export type EmblaContext = EmblaCarouselConfig & {
	orientation: 'horizontal' | 'vertical';
	scrollNext: () => void;
	scrollPrev: () => void;
	canScrollNext: boolean;
	canScrollPrev: boolean;
	handleKeyDown: (event: KeyboardEvent) => void;
	onInit: EmblaInit;
};

export const [getEmblaContext, setEmblaContext] = createContext<EmblaContext>();

export const controlClass = [
	'absolute z-10 flex touch-manipulation items-center justify-center text-navy',
	'from-[#ffffffe6] via-[#ffffffb3] via-70% to-[#ffffff66] backdrop-blur-[2px]',
	'forced-colors:bg-[Canvas] forced-colors:text-[ButtonText]',
	'motion-safe:transition-opacity motion-safe:duration-250 motion-safe:ease-[ease]',
	'before:absolute before:size-9 before:rounded-full before:opacity-0 before:outline enabled:not-aria-disabled:hover:before:opacity-100 focus-visible:-outline-offset-4',
	'motion-safe:before:transition-opacity motion-safe:before:duration-175 motion-safe:before:ease-[ease-out]'
];
