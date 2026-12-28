<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';

	let { title, success, children }: { title: string; success: boolean; children: Snippet } =
		$props();
</script>

<Dialog.Content class="feedback-dialog">
	<svg
		aria-hidden="true"
		viewBox="0 0 88 88"
		class="mx-auto mt-8 mb-5 size-22"
		fill="none"
		stroke-width="4"
	>
		{#if success}
			<circle cx="44" cy="44" r="42" stroke="#a5dc86" stroke-opacity="0.2" />
			<path
				class="check"
				d="M22 45L37 60L70 27"
				stroke="#a5dc86"
				stroke-width="5"
				stroke-linecap="round"
				pathLength="1"
			/>
		{:else}
			<g class="error" stroke="#f27474">
				<circle cx="44" cy="44" r="42" />
				<path d="M29 29L59 59M29 59L59 29" stroke-width="5" stroke-linecap="round" />
			</g>
		{/if}
	</svg>
	<Dialog.Header>
		<Dialog.Title>{title}</Dialog.Title>
		<Dialog.Description>{@render children()}</Dialog.Description>
	</Dialog.Header>
	<Dialog.Footer>
		<Dialog.Close
			class={[
				'm-[5px] rounded-[5px] bg-[#7cd1f9] px-6 py-2.5 font-control text-sm leading-[normal] font-semibold text-white',
				'hover:bg-[#78cbf2] active:bg-[#70bce0]',
				'focus:shadow-[0_0_0_1px_white,0_0_0_3px_rgba(43,114,165,0.29)] focus:outline-none'
			]}
		>
			OK
		</Dialog.Close>
	</Dialog.Footer>
</Dialog.Content>

<style>
	:global(.feedback-dialog[data-state='open']) {
		animation: show-result 0.3s;
	}

	.check {
		stroke-dasharray: 1;
		animation: draw-check 0.35s 0.4s backwards;
	}

	.error {
		transform-origin: center;
		animation: show-error 0.5s;
	}

	.error path {
		transform-origin: center;
		animation: show-result 0.25s 0.25s backwards;
	}

	@keyframes draw-check {
		from {
			stroke-dashoffset: 1;
		}
	}

	@keyframes show-error {
		from {
			opacity: 0;
			transform: rotateX(100deg);
		}
	}

	@keyframes show-result {
		1% {
			transform: scale(0.5);
		}

		45% {
			transform: scale(1.05);
		}

		80% {
			transform: scale(0.95);
		}
	}
</style>
