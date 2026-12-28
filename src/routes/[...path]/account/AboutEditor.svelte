<script lang="ts">
	import type { Config } from 'dompurify';
	import { getAbortSignal } from 'svelte';
	import { on } from 'svelte/events';

	let { value }: { value: string } = $props();

	const sanitizer = {
		ALLOWED_TAGS: [
			'p',
			'br',
			'hr',
			'h1',
			'h2',
			'h3',
			'h4',
			'h5',
			'h6',
			'strong',
			'em',
			'del',
			'a',
			'img',
			'blockquote',
			'pre',
			'code',
			'ol',
			'ul',
			'li',
			'table',
			'thead',
			'tbody',
			'tr',
			'th',
			'td'
		],
		ALLOWED_ATTR: ['title', 'start', 'alt'],
		ADD_ATTR: (name, tag) => (tag === 'img' && name === 'src') || (tag === 'a' && name === 'href'),
		ALLOW_DATA_ATTR: false,
		ALLOW_ARIA_ATTR: false,
		RETURN_DOM_FRAGMENT: true
	} satisfies Config;

	function allowedUrl(value: string, kind: 'image' | 'link') {
		if (kind === 'image' && !/^https?:\/\/[^/\\]/i.test(value)) {
			return false;
		}

		try {
			const url = new URL(value, document.baseURI);
			if (url.username || url.password) {
				return false;
			}
			if (url.protocol === 'https:' || url.protocol === 'http:') {
				return true;
			}
			return kind === 'link' && (url.protocol === 'mailto:' || url.protocol === 'tel:');
		} catch {
			return false;
		}
	}

	function filterPreviewUrls(content: DocumentFragment) {
		for (const image of content.querySelectorAll('img')) {
			if (!allowedUrl(image.getAttribute('src') ?? '', 'image')) {
				image.remove();
			}
		}

		for (const link of content.querySelectorAll('a[href]')) {
			if (!allowedUrl(link.getAttribute('href') ?? '', 'link')) {
				link.removeAttribute('href');
			}
		}
	}

	const toolbar = [
		'bold',
		'italic',
		'heading',
		'|',
		'quote',
		'unordered-list',
		'ordered-list',
		'|',
		'link',
		'image',
		'|',
		'preview',
		'side-by-side',
		'fullscreen',
		'|',
		{
			name: 'guide',
			title: 'Markdown Guide',
			className: 'fa fa-question-circle',
			noDisable: true,
			action: () =>
				window.open('https://simplemde.com/markdown-guide', '_blank', 'noopener,noreferrer')
		}
	] as const;

	function attachEditor(textarea: HTMLTextAreaElement) {
		const signal = getAbortSignal();
		Promise.all([
			import('easymde'),
			import('marked'),
			import('dompurify'),
			import('easymde/dist/easymde.min.css')
		]).then(([{ default: EasyMDE }, { marked }, { default: DOMPurify }]) => {
			if (signal.aborted) {
				return;
			}

			const editor = new EasyMDE({
				element: textarea,
				forceSync: true,
				autoDownloadFontAwesome: false,
				spellChecker: false,
				nativeSpellcheck: false,
				previewClass: ['editor-preview', 'editorial'],
				previewRender(markdown, preview) {
					const html = marked.parse(markdown, { async: false, breaks: true });
					const content = DOMPurify.sanitize(html, sanitizer) ?? document.createDocumentFragment();
					filterPreviewUrls(content);
					preview.replaceChildren(content);
					return null;
				},
				toolbar
			});

			editor.codemirror.getInputField().setAttribute('aria-label', 'About Text');
			editor.codemirror.addKeyMap({ Tab: false, 'Shift-Tab': false });

			const buttons = textarea.parentElement?.querySelectorAll('.editor-toolbar button');
			for (const button of buttons ?? []) {
				button.removeAttribute('tabindex');
			}

			function exitFullscreenOnOutsideFocus(event: FocusEvent) {
				const target = event.target;
				if (!editor.isFullscreenActive() || !(target instanceof Element)) {
					return;
				}

				if (!textarea.parentElement?.contains(target)) {
					EasyMDE.toggleFullScreen(editor);
					target.scrollIntoView({ block: 'nearest' });
				}
			}
			on(document, 'focusin', exitFullscreenOnOutsideFocus, { signal });

			signal.addEventListener('abort', () => {
				if (editor.isFullscreenActive()) {
					EasyMDE.toggleFullScreen(editor);
				}
				editor.cleanup();
				editor.toTextArea();
			});
		});
	}
</script>

<div class="about-editor [&_.CodeMirror-focused]:field-outline">
	<textarea
		name="AboutText"
		id="AboutText"
		autocomplete="off"
		spellcheck="false"
		placeholder="Tell us about yourself"
		class="form-control placeholder:text-muted-foreground focus:field-outline"
		{value}
		{@attach attachEditor}
	></textarea>
</div>

<style>
	.about-editor :global {
		.EasyMDEContainer .CodeMirror {
			border-color: #ddd;
			z-index: 1;
		}

		.EasyMDEContainer .CodeMirror-fullscreen {
			z-index: 9;
			outline-offset: -3px;
		}

		.EasyMDEContainer .CodeMirror-placeholder {
			color: var(--color-neutral-600);
			opacity: 1;
		}

		.editorial pre:has(a[href]),
		.editorial a[href] pre {
			background-color: var(--color-card);
		}

		.editor-toolbar:not(.fullscreen) {
			border-color: #bbb;
			opacity: 0.6;
		}

		.editor-toolbar:not(.fullscreen):hover {
			opacity: 0.8;
		}

		.editor-toolbar.fullscreen {
			overflow: auto hidden;
			scroll-padding-inline: 30px;
			white-space: nowrap;
		}

		.editor-toolbar button {
			color: #2c3e50;
			width: 30px;
			padding: 0;
			letter-spacing: normal;
		}

		@media (prefers-reduced-motion: no-preference) {
			.editor-toolbar:not(.fullscreen) {
				transition: opacity 175ms ease-out;
			}

			.editor-toolbar button:enabled:not(:focus-visible) {
				transition:
					background-color 175ms ease-out,
					border-color 175ms ease-out,
					outline-color 175ms ease-out;

				@media (forced-colors: none) {
					outline: 1px solid transparent;
					outline-offset: -1px;
				}
			}
		}

		@media (hover: hover) {
			.editor-toolbar button:enabled:hover:not(:focus-visible) {
				outline: 1px solid var(--color-navy);
				outline-offset: -1px;
			}
		}

		.editor-toolbar button:focus-visible {
			outline-offset: -2px;
		}

		.editor-toolbar.disabled-for-preview button:not(.no-disable) {
			opacity: 1;
			background: white;
			border-color: transparent;
		}

		@media (width <= 700px) {
			.editor-toolbar button.no-mobile {
				display: none;
			}
		}

		.editor-toolbar .fa {
			font: 900 1em/30px var(--font-icon);
		}

		.fa-bold::before {
			content: '\f032';
		}
		.fa-italic::before {
			content: '\f033';
		}
		.fa-heading::before {
			content: '\f1dc';
		}
		.fa-quote-left::before {
			content: '\f10d';
		}
		.fa-list-ul::before {
			content: '\f0ca';
		}
		.fa-list-ol::before {
			content: '\f0cb';
		}
		.fa-link::before {
			content: '\f0c1';
		}
		.fa-image::before {
			content: '\f03e';
		}
		.fa-eye::before {
			content: '\f06e';
		}
		.fa-columns::before {
			content: '\f0db';
		}
		.fa-arrows-alt::before {
			content: '\f0b2';
		}
		.fa-question-circle::before {
			content: '\f059';
		}

		.cm-header-1 {
			font-size: 200%;
			line-height: 200%;
		}
		.cm-header-2 {
			font-size: 160%;
			line-height: 160%;
		}
		.cm-header-3 {
			font-size: 125%;
			line-height: 125%;
		}
		.cm-header-4 {
			font-size: 110%;
			line-height: 110%;
		}
		.cm-header-5,
		.cm-header-6 {
			font-size: inherit;
			line-height: inherit;
		}
	}
</style>
