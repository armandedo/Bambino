import { CatalogueFiltersQuery, ProductsQuery } from '@bambino/api-client';
import type { MetadataRoute } from 'next';
import { load } from '@/lib/api';
import { SHOP_AGES } from '@/lib/shop-ages';
import { shopPath } from '@/lib/shop-url';
import { absoluteUrl } from '@/lib/site-url';

export const revalidate = 3600;

/**
 * Public pages, the shop's age and category shelves and every active product, on the site's public address. If
 * the API is down, the static pages and the ages are still listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['/', '/fit', '/help', '/delivery-returns', '/privacy', '/terms'];
  const ages = SHOP_AGES.map((age) => shopPath({ age: age.slug }));
  const [filters, products] = await Promise.all([
    load(CatalogueFiltersQuery),
    load(ProductsQuery, { first: 100, filter: { oneTimeEligible: true } }),
  ]);
  const categories = filters.ok
    ? filters.data.categories.map((item) => shopPath({ category: item.slug }))
    : [];
  const productPages = products.ok
    ? products.data.products.edges.map(({ node }) => `/products/${node.slug}`)
    : [];
  return [...pages, ...ages, ...categories, ...productPages].map((path) => ({ url: absoluteUrl(path) }));
}
