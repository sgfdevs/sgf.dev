import type { IApiContentModel } from '#lib/server/api/generated/delivery.ts';

export function parentPath(path: string) {
	return path.replace(/\/[^/]+\/?$/, '');
}

export function companiesInOrder(items: IApiContentModel[]) {
	const folders = new Map<string, number>();
	for (const item of items) {
		if (item.contentType === 'companies' && item.route.path) {
			folders.set(item.route.path.replace(/\/$/, ''), folders.size);
		}
	}

	// Delivery sorts siblings from different folders together by sortOrder.
	const folderOrder = (item: IApiContentModel) =>
		folders.get(parentPath(item.route.path ?? '')) ?? folders.size;
	return items
		.filter((item) => item.contentType === 'company')
		.sort((a, b) => folderOrder(a) - folderOrder(b));
}
