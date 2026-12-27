import type { IApiContentModelOutput } from '#lib/server/api/generated/delivery.schemas.ts';

export function parentPath(path: string) {
	return path.replace(/\/[^/]+\/?$/, '');
}

export function companiesInOrder(items: IApiContentModelOutput[]) {
	const folders = new Map<string, number>();
	for (const item of items) {
		if (item.contentType === 'companies' && item.route.path) {
			folders.set(item.route.path.replace(/\/$/, ''), folders.size);
		}
	}

	// Delivery sorts siblings from different folders together by sortOrder.
	const folderOrder = (item: IApiContentModelOutput) =>
		folders.get(parentPath(item.route.path ?? '')) ?? folders.size;
	return items
		.filter((item) => item.contentType === 'company')
		.sort((a, b) => folderOrder(a) - folderOrder(b));
}
