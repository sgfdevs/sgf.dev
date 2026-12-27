import type { Preview } from '@storybook/sveltekit';
import '../src/app.css';

export default {
	parameters: {
		layout: 'fullscreen',
		a11y: { test: 'error' }
	}
} satisfies Preview;
