import { CatalogueFiltersQuery } from '@bambino/api-client';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/json-ld';
import { type ShopSearchParams, ShopView } from '@/components/storefront/shop-view';
import { load } from '@/lib/api';
import { loadShopIndex } from '@/lib/shop-index-server';
import { shelfMetadata } from '@/lib/shop-seo';
import { storeJsonLd, websiteJsonLd } from '@/lib/structured-data';

export async function generateMetadata(): Promise<Metadata> {
  const [index, filters] = await Promise.all([loadShopIndex(), load(CatalogueFiltersQuery)]);
  return shelfMetadata(index, filters.ok ? filters.data.categories : []);
}

/** The home page is the shop: the first thing a visitor sees is clothes to browse. */
export default function HomePage({ searchParams }: { searchParams: ShopSearchParams }) {
  return (
    <>
      <JsonLd data={[storeJsonLd(), websiteJsonLd()]} />
      <ShopView searchParams={searchParams} shelf={{}} />
    </>
  );
}
