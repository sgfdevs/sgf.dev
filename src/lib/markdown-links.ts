function hasText(value: string | null) {
	return /[^\s\u200B]/u.test(value ?? '');
}

function hasLabel(element: HTMLElement) {
	return hasText(element.ariaLabel) || hasText(element.getAttribute('aria-labelledby'));
}

export function prepareMarkdownLink(link: HTMLAnchorElement) {
	if (hasText(link.textContent)) {
		return;
	}

	const images = Array.from(link.querySelectorAll('img'));
	if (!images.length) {
		if (!link.querySelector('hr')) {
			link.removeAttribute('href');
		}
		return;
	}
	if (hasLabel(link) || hasText(link.title)) {
		return;
	}
	if (images.some((image) => hasText(image.alt) || hasLabel(image))) {
		return;
	}

	// Chromium ignores the image title when alt is empty.
	const titles = images.map((image) => image.title).filter(hasText);
	if (titles.length) {
		link.ariaLabel = titles.join(' ');
		return;
	}

	const href = link.getAttribute('href')?.trim();
	if (!href || href.startsWith('?') || href.startsWith('#')) {
		return;
	}

	const url = URL.parse(href, document.baseURI);
	if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) {
		return;
	}
	link.ariaLabel = url.origin === location.origin ? url.pathname : url.origin + url.pathname;
}

export function markdownLinks(html: string) {
	if (!html.includes('<a ')) {
		return;
	}

	return (container: HTMLElement) => {
		for (const link of container.querySelectorAll<HTMLAnchorElement>('a[href]')) {
			prepareMarkdownLink(link);
		}
	};
}
