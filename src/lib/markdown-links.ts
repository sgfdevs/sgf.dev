function hasText(value: string | null) {
	return /[^\s\u200B]/u.test(value ?? '');
}

function hasLabel(element: HTMLElement) {
	return hasText(element.ariaLabel) || hasText(element.getAttribute('aria-labelledby'));
}

export function labelImageLinks(content: ParentNode) {
	for (const link of content.querySelectorAll<HTMLAnchorElement>('a[href]:has(img)')) {
		if (hasText(link.textContent) || hasText(link.title) || hasLabel(link)) {
			continue;
		}

		const images = Array.from(link.querySelectorAll('img'));
		if (!images.some((image) => hasText(image.alt) || hasLabel(image))) {
			link.ariaLabel = link.getAttribute('href');
		}
	}
}

export function markdownLinks(html: string) {
	if (html.includes('<img')) {
		return (container: HTMLElement) => labelImageLinks(container);
	}
}
