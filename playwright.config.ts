import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	testMatch: '**/{integration,e2e}/**/*.spec.ts',
	workers: 1,
	use: {
		extraHTTPHeaders: { 'x-forwarded-proto': 'http' },
		serviceWorkers: 'block'
	}
});
