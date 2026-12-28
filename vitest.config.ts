import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

declare module 'vitest/browser' {
	interface BrowserCommands {
		setReducedMotion(value: 'reduce' | null): Promise<void>;
	}
}

export default defineConfig({
	test: {
		projects: [
			'vitest.unit.config.ts',
			{
				extends: './vite.config.ts',
				plugins: [storybookTest()],
				server: {
					headers: {
						'Content-Security-Policy': "default-src 'self' data: blob: 'unsafe-inline'"
					}
				},
				test: {
					name: 'storybook',
					browser: {
						enabled: true,
						headless: true,
						provider: playwright(),
						commands: {
							setReducedMotion({ page }, reducedMotion: 'reduce' | null) {
								return page.emulateMedia({ reducedMotion });
							}
						},
						instances: [{ browser: 'chromium' }],
						screenshotFailures: false
					}
				}
			}
		]
	}
});
