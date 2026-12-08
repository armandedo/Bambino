import type { Metadata } from 'next';
import { JsonLd } from '@/components/json-ld';
import { resolveShelf } from '@/components/storefront/shelf';
import { type ShopSearchParams, ShopView } from '@/components/storefront/shop-view';
import { breadcrumbJsonLd } from '@/lib/structured-data';

type Params = Promise<{ shelf: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { shelf } = await params;
  return (await resolveShelf(`/${shelf}`)).metadata;
}

/** An age (/baby) or a category (/sleepwear) on its own. */
export default async function ShelfPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: ShopSearchParams;
}) {
  const { shelf } = await params;
  const resolved = await resolveShelf(`/${shelf}`);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(resolved.crumbs)} />
      <ShopView searchParams={searchParams} shelf={resolved.shelf} />
    </>
  );
}
