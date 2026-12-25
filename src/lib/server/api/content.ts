import { delivery } from './client';
import { cachedContent } from './cached-content';
import type { GetContentItemByPathParams, GetContentParams } from './generated/delivery';

export const getPageByPath = cachedContent((path: string, params?: GetContentItemByPathParams) =>
	delivery.getContentItemByPath({ path }, params, { headers: { 'Start-Item': 'home' } })
);

export const getContent = cachedContent((params: GetContentParams) => delivery.getContent(params));
