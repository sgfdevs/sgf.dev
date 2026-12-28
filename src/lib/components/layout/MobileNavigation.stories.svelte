<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { links } from '../../../../tests/fixtures/storybook/navigation.ts';
	import { expect, waitFor } from 'storybook/test';
	import MobileNavigation from './MobileNavigation.svelte';

	const { Story } = defineMeta({
		title: 'Site/Mobile navigation',
		component: MobileNavigation,
		globals: { viewport: { value: 'mobile2' } },
		args: { links }
	});

	const accountLink =
		'group block pb-[7px] text-[15px] leading-[30px] font-bold tracking-[0.5px] transition-[color] duration-250 ease-[ease] [&:hover]:text-sky-on-light motion-reduce:transition-none';
</script>

<Story
	name="Main and account links"
	play={async ({ canvas, userEvent }) => {
		const menu = await canvas.findByRole('button', { name: 'Menu' });
		await userEvent.click(menu);
		const about = await canvas.findByRole('button', { name: 'About' });
		await userEvent.click(about);
		await userEvent.tab();
		await expect(canvas.getByRole('link', { name: 'Springfield Devs' })).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		await expect(about).toHaveAttribute('aria-expanded', 'false');
		await expect(about).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(menu).toHaveFocus());
		await expect(menu).toHaveAttribute('aria-expanded', 'false');
	}}
>
	{#snippet template({ links })}
		<div class="flex justify-end p-6 [&_:focus-visible]:outline-offset-3">
			<MobileNavigation {links}>
				{#snippet accountNavigation()}
					<nav aria-label="Account">
						<ul>
							<li>
								<a href="#login" class={accountLink}><span class="link-sweep">Login</span></a>
							</li>
							<li>
								<a href="#register" class={accountLink}><span class="link-sweep">Sign Up</span></a>
							</li>
						</ul>
					</nav>
				{/snippet}
			</MobileNavigation>
		</div>
	{/snippet}
</Story>
