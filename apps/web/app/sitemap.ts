import { CatalogueFiltersQuery } from '@bambino/api-client';
import type { MetadataRoute } from 'next';
import { load } from '@/lib/api';
import { SHOP_AGES } from '@/lib/shop-ages';
import { shelfIndexing } from '@/lib/shop-index';
import { loadShopIndex } from '@/lib/shop-index-server';
import { type ShopShelf, shopPath } from '@/lib/shop-url';
import { absoluteUrl } from '@/lib/site-url';

export const revalidate = 3600;

/**
 * The pages search engines should index, on the site's public address: the static pages, every shelf with stock
 * (an age-and-category shelf only with enough products to stand on its own) and every product, sold out or not.
 * Nothing is kept by hand. If the API is down, only the static pages are listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['/', '/fit', '/help', '/delivery-returns', '/privacy', '/terms'];
  const [index, filters] = await Promise.all([loadShopIndex(), load(CatalogueFiltersQuery)]);
  const categories = filters.ok ? filters.data.categories.map((item) => item.slug) : [];
  const shelves: ShopShelf[] = [
    ...SHOP_AGES.map((age) => ({ age: age.slug })),
    ...categories.map((category) => ({ category })),
    ...SHOP_AGES.flatMap((age) => categories.map((category) => ({ age: age.slug, category }))),
  ];
  const shelfPages = index
    ? shelves.filter((shelf) => shelfIndexing(index, shelf) === 'index').map(shopPath)
    : [];
  const productPages = index ? index.productSlugs.map((slug) => `/products/${slug}`) : [];
  return [...pages, ...shelfPages, ...productPages].map((path) => ({ url: absoluteUrl(path) }));
}
