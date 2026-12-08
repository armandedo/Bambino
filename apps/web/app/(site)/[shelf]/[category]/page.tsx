import type { Metadata } from 'next';
import { JsonLd } from '@/components/json-ld';
import { resolveShelf } from '@/components/storefront/shelf';
import { type ShopSearchParams, ShopView } from '@/components/storefront/shop-view';
import { breadcrumbJsonLd } from '@/lib/structured-data';

type Params = Promise<{ shelf: string; category: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { shelf, category } = await params;
  return (await resolveShelf(`/${shelf}/${category}`)).metadata;
}

/** One category within one age: /baby/sleepwear. */
export default async function AgeCategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: ShopSearchParams;
}) {
  const { shelf, category } = await params;
  const resolved = await resolveShelf(`/${shelf}/${category}`);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(resolved.crumbs)} />
      <ShopView searchParams={searchParams} shelf={resolved.shelf} />
    </>
  );
}
