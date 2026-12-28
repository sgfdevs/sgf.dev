<script lang="ts">
	import { cn } from '#lib/utils.ts';
	import {
		type CarouselAPI,
		type CarouselProps,
		type EmblaContext,
		setEmblaContext
	} from './context.ts';

	let {
		ref = $bindable(null),
		opts = {},
		plugins = [],
		setApi,
		orientation = 'horizontal',
		class: className,
		children,
		...restProps
	}: CarouselProps = $props();

	const wheelGestureGapMs = 160;
	let lastWheelTime = -Infinity;
	let api: CarouselAPI | undefined;
	const carouselState = $state<EmblaContext>({
		get orientation() {
			return orientation;
		},
		get options() {
			return opts;
		},
		get plugins() {
			return plugins;
		},
		canScrollNext: false,
		canScrollPrev: false,
		scrollPrev,
		scrollNext,
		handleKeyDown,
		onInit
	});

	setEmblaContext(carouselState);

	function scrollPrev() {
		if (carouselState.canScrollPrev) {
			api?.scrollPrev();
		}
	}

	function scrollNext() {
		if (carouselState.canScrollNext) {
			api?.scrollNext();
		}
	}

	function syncControls(carousel: CarouselAPI) {
		carouselState.canScrollNext = carousel.canScrollNext();
		carouselState.canScrollPrev = carousel.canScrollPrev();
	}

	function handleWheel(event: WheelEvent) {
		if (orientation !== 'horizontal' || event.ctrlKey || event.defaultPrevented) {
			return;
		}

		const shiftWheel = event.shiftKey && event.deltaX === 0;
		if (!shiftWheel && Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
			return;
		}

		const delta = shiftWheel ? event.deltaY : event.deltaX;
		if (!delta || (!carouselState.canScrollNext && !carouselState.canScrollPrev)) {
			return;
		}

		event.preventDefault();
		const newGesture = event.timeStamp - lastWheelTime >= wheelGestureGapMs;
		lastWheelTime = event.timeStamp;
		if (!newGesture) {
			return;
		}

		if (delta > 0) {
			scrollNext();
		} else {
			scrollPrev();
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		const horizontal = orientation === 'horizontal';
		if (event.key === (horizontal ? 'ArrowLeft' : 'ArrowUp')) {
			event.preventDefault();
			scrollPrev();
		} else if (event.key === (horizontal ? 'ArrowRight' : 'ArrowDown')) {
			event.preventDefault();
			scrollNext();
		}
	}

	function onInit(event: CustomEvent<CarouselAPI>) {
		api = event.detail;
		syncControls(api);
		api.on('select', syncControls);
		api.on('reInit', syncControls);
		api.on('destroy', () => setApi?.(undefined));
		setApi?.(api);
	}
</script>

<div
	bind:this={ref}
	data-slot="carousel"
	class={cn('relative', className)}
	role="region"
	aria-roledescription="carousel"
	onwheel={handleWheel}
	{...restProps}
>
	{@render children?.()}
</div>
