import { CatalogueFiltersQuery } from '@bambino/api-client';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { load } from '@/lib/api';
import { shopAgeBySlug } from '@/lib/shop-ages';
import { loadShopIndex } from '@/lib/shop-index-server';
import { shelfMetadata } from '@/lib/shop-seo';
import { type ShopShelf, readShopPath, shopPath } from '@/lib/shop-url';

/**
 * The shelf a shop path names (/baby, /sleepwear, /baby/sleepwear), or a 404 for anything else. If the catalogue
 * cannot be read, the path is taken as it is, so an API outage shows the shop's error message rather than turning
 * real shelves into "not found" pages.
 */
export async function resolveShelf(
  path: string,
): Promise<{ shelf: ShopShelf; metadata: Metadata; crumbs: { name: string; path: string }[] }> {
  const filters = await load(CatalogueFiltersQuery);
  const categories = filters.ok ? filters.data.categories : [];
  const allowed = filters.ok ? categories.map((item) => item.slug) : path.split('/').filter(Boolean);
  const shelf = readShopPath(path, allowed);
  if (!shelf) notFound();
  const category = categories.find((item) => item.slug === shelf.category);
  const index = await loadShopIndex();
  const age = shopAgeBySlug(shelf.age);
  // The breadcrumb follows the path: Home > Baby > Sleepwear.
  const crumbs = [
    { name: 'Home', path: '/' },
    ...(age ? [{ name: age.label, path: shopPath({ age: age.slug }) }] : []),
    ...(shelf.category
      ? [
          {
            name: category?.name ?? shelf.category,
            path: shopPath({ age: age?.slug, category: shelf.category }),
          },
        ]
      : []),
  ];
  return { shelf, metadata: shelfMetadata(index, categories, age, category), crumbs };
}
