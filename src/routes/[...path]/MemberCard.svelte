<script lang="ts">
	import type { PageData } from './$types';

	let { member }: { member: NonNullable<PageData['directory']>['members'][number] } = $props();
</script>

<div
	data-sveltekit-preload-data="off"
	class="max-w-full rounded-[27px] border border-[#f5f7f7] [&_a:focus-visible]:outline-none"
>
	<figure class="relative h-[228px] overflow-hidden rounded-t-[27px]">
		{#snippet portrait()}
			<img
				class="inline size-full object-cover align-baseline"
				src={member.image}
				alt={`${member.name} Profile Image`}
				loading="lazy"
			/>
		{/snippet}
		{#if member.href}
			<a class="text-sky-blue" href={member.href}>{@render portrait()}</a>
		{:else}
			{@render portrait()}
		{/if}
		<figcaption class="absolute right-0 bottom-4">
			{#each member.tags as tag}
				<div class="mb-2 bg-[#6f9dca] pr-[5px] pl-[14px] text-[14px] leading-[23px] text-white">
					{tag}
				</div>
			{/each}
		</figcaption>
	</figure>
	<div class="rounded-b-[27px] bg-white px-4 pt-[14px] pb-[13px] text-navy">
		<dl class="text-center leading-[1.5]">
			<dt class="font-semibold">{member.name}</dt>
			<dd class="text-[15px]">{member.location}</dd>
		</dl>
		{#if member.href}
			<footer class="mt-5 flex">
				<a
					href={member.href}
					class="inline-flex h-[30px] items-center rounded-[25.5px] border border-sky-blue px-[14px] text-[14px] font-semibold"
				>
					Profile
				</a>
			</footer>
		{/if}
	</div>
</div>

<style>
	figcaption div {
		clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 7px 50%);
	}
</style>
