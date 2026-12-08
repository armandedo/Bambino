import 'server-only';
import { ProductsQuery } from '@bambino/api-client';
import { cache } from 'react';
import { loadSummary } from './api';
import { type IndexedProduct, type ShopIndex, buildShopIndex } from './shop-index';

/** Enough pages for 2,000 products; the API serves at most 100 a page. */
const MAX_PAGES = 20;

/**
 * Every product the shop sells, read once per request and cached for about a minute across requests: the menu,
 * titles, robots and sitemap need to know which shelves have stock, not the exact count this second. Undefined
 * when the API cannot be read, so callers fall back to safe defaults.
 */
export const loadShopIndex = cache(async (): Promise<ShopIndex | undefined> => {
  const products: IndexedProduct[] = [];
  let after: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await loadSummary(ProductsQuery, {
      filter: { oneTimeEligible: true },
      first: 100,
      ...(after ? { after } : {}),
    });
    if (!result.ok) return undefined;
    products.push(...result.data.products.edges.map((edge) => edge.node));
    const { hasNextPage, endCursor } = result.data.products.pageInfo;
    if (!hasNextPage || !endCursor) break;
    after = endCursor;
  }
  return buildShopIndex(products);
});
