import type { StorybookConfig } from '@storybook/sveltekit';

export default {
	framework: '@storybook/sveltekit',
	stories: ['../src/**/*.stories.svelte'],
	addons: ['@storybook/addon-a11y', '@storybook/addon-vitest'],
	core: {
		disableTelemetry: true,
		disableWhatsNewNotifications: true
	},
	features: {
		sidebarOnboardingChecklist: false,
		menuOnboardingChecklist: false
	}
} satisfies StorybookConfig;
