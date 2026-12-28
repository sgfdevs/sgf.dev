<script lang="ts">
	import type { Config } from 'dompurify';
	import type EasyMDE from 'easymde';
	import { getAbortSignal } from 'svelte';
	import { labelImageLinks } from '#lib/markdown-links.ts';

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
			const hasText = /[^\s\u200B]/u.test(link.textContent);
			const empty = !hasText && !link.querySelector('img, hr');
			if (empty || !allowedUrl(link.getAttribute('href') ?? '', 'link')) {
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

	function connectToolbar(editor: EasyMDE, signal: AbortSignal) {
		const cm = editor.codemirror;
		const input = cm.getInputField();
		input.setAttribute('aria-label', 'About Text');
		cm.addKeyMap({ Tab: false, 'Shift-Tab': false });

		const bar = cm.getWrapperElement().parentElement?.querySelector('.editor-toolbar');
		const preview = bar?.querySelector<HTMLButtonElement>('button.preview');
		if (!bar || !preview) {
			return;
		}

		for (const button of bar.querySelectorAll('button')) {
			button.tabIndex = 0;
		}

		// EasyMDE reports both shortcut and pointer changes through toolbar classes.
		const formatting = bar.querySelectorAll<HTMLButtonElement>('button:not(.no-disable)');
		const toggles = bar.querySelectorAll<HTMLButtonElement>('button:not(.guide, .heading)');
		const syncToolbar = () => {
			const previewing = bar.classList.contains('disabled-for-preview');
			if (previewing && document.activeElement === input) {
				preview.focus({ focusVisible: true });
			}
			if (input.inert !== previewing) {
				input.inert = previewing;
			}

			for (const button of formatting) {
				if (button.disabled !== previewing) {
					button.disabled = previewing;
				}
			}

			for (const button of toggles) {
				const pressed = String(button.classList.contains('active'));
				if (button.ariaPressed !== pressed) {
					button.ariaPressed = pressed;
				}
			}
		};

		syncToolbar();
		const observer = new MutationObserver(syncToolbar);
		observer.observe(bar, { subtree: true, attributeFilter: ['class'] });
		signal.addEventListener('abort', () => observer.disconnect());

		const closePreview = (event: KeyboardEvent) => {
			if (input.inert && (event.ctrlKey || event.metaKey) && event.key === 'p') {
				event.preventDefault();
				preview.click();
				queueMicrotask(() => cm.focus());
			}
		};
		preview.addEventListener('keydown', closePreview, { signal });
	}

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

			function restoreFocus() {
				if (signal.aborted) {
					return;
				}
				const focused = document.activeElement;
				if (focused === document.body || focused?.closest('.editor-preview-side')) {
					editor.codemirror.focus();
				}
				document.activeElement?.scrollIntoView({ block: 'nearest' });
			}

			let rendered: { preview: HTMLElement; markdown: string } | undefined;
			const editor = new EasyMDE({
				element: textarea,
				forceSync: true,
				autoDownloadFontAwesome: false,
				spellChecker: false,
				nativeSpellcheck: false,
				previewClass: ['editor-preview', 'editorial'],
				previewRender(markdown, preview) {
					// EasyMDE also renders on scroll. Keep focused links in the document.
					if (
						rendered?.preview === preview &&
						rendered.markdown === markdown &&
						preview.hasChildNodes()
					) {
						return null;
					}

					const html = marked.parse(markdown, { async: false, breaks: true });
					const content = DOMPurify.sanitize(html, sanitizer) ?? document.createDocumentFragment();
					filterPreviewUrls(content);
					labelImageLinks(content);
					preview.replaceChildren(content);
					rendered = { preview, markdown };
					return null;
				},
				onToggleFullScreen(fullscreen) {
					if (!fullscreen) {
						requestAnimationFrame(restoreFocus);
					}
				},
				toolbar
			});

			connectToolbar(editor, signal);

			function exitFullscreen() {
				if (editor.isFullscreenActive()) {
					EasyMDE.toggleFullScreen(editor);
				}
			}

			function handleFocus(event: FocusEvent) {
				if (event.target instanceof Node && !textarea.parentElement?.contains(event.target)) {
					exitFullscreen();
				}
			}
			document.addEventListener('focusin', handleFocus, { signal });

			signal.addEventListener('abort', () => {
				exitFullscreen();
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

		.editor-toolbar:not(.fullscreen):focus-within {
			opacity: 1;
		}

		.editor-preview:focus-visible {
			outline-offset: -3px;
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
					background-color 175ms steps(2, jump-none),
					color 175ms steps(2, jump-none),
					border-color 175ms ease-out,
					outline-color 175ms ease-out;

				@media (forced-colors: none) {
					outline: 1px solid transparent;
					outline-offset: -1px;
				}
			}
		}

		@media (hover: hover) and (forced-colors: none) {
			.editor-toolbar button:enabled:hover:not(:focus-visible) {
				outline: 1px solid var(--color-navy);
				outline-offset: -1px;
			}

			.editor-toolbar button:enabled.active:hover:not(:focus-visible) {
				outline-color: white;
				outline-offset: -3px;
			}
		}

		.editor-toolbar button:focus-visible {
			outline-offset: -2px;
		}

		.editor-toolbar button:enabled.active {
			background: var(--color-navy);
			color: white;
			border-color: var(--color-navy);
		}

		.editor-toolbar button:enabled.active:focus-visible {
			outline-color: currentColor;
			outline-offset: -4px;
		}

		@media (forced-colors: active) {
			.editor-toolbar:not(.fullscreen),
			.editor-toolbar:not(.fullscreen):hover {
				opacity: 1;
			}

			.editor-toolbar button:enabled.active {
				border-bottom: 4px solid ButtonText;
			}

			.editor-toolbar button:enabled:hover {
				border-style: dashed;
			}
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

		@media (forced-colors: none) {
			.cm-s-easymde .cm-link {
				color: var(--color-sky-on-light);
			}

			.cm-link.cm-comment:not(.CodeMirror-selectedtext) {
				background: var(--color-card);
			}

			.cm-s-easymde .cm-url,
			.cm-link.CodeMirror-selectedtext {
				color: var(--color-navy);
			}

			.cm-link::selection,
			.cm-url::selection {
				background: var(--color-navy);
				color: white;
			}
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
