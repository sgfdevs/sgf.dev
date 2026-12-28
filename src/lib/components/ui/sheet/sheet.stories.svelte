<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import * as Sheet from './index.ts';

	const { Story } = defineMeta({
		title: 'UI/Sheet',
		component: Sheet.Content,
		args: { side: 'right' },
		argTypes: {
			side: { control: 'inline-radio', options: ['right', 'left', 'top', 'bottom'] }
		}
	});
</script>

<script lang="ts">
	let open = $state(false);

	function closeMenu() {
		open = false;
	}
</script>

<Story name="Site menu">
	{#snippet template({ side })}
		<div class="p-6">
			<Sheet.Root bind:open>
				<Sheet.Trigger type="button" class="flex items-center gap-7.5 hover:text-sky-on-light">
					<span aria-hidden="true" class="font-icon font-black">&#xf0c9;</span>
					Menu
				</Sheet.Trigger>
				<Sheet.Content {side} class="p-6">
					<Sheet.Title>Menu</Sheet.Title>
					<nav
						aria-label="Main"
						class="flex flex-col gap-[7px] text-[15px] leading-[30px] font-bold tracking-[0.5px] uppercase [&_a:hover]:text-sky-on-light"
					>
						<a href="#about" onclick={closeMenu}>About</a>
						<a href="#groups" onclick={closeMenu}>Groups</a>
						<a href="#directory" onclick={closeMenu}>Directory</a>
					</nav>
				</Sheet.Content>
			</Sheet.Root>
		</div>
	{/snippet}
</Story>
