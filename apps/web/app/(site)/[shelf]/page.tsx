import type { Metadata } from 'next';
import { resolveShelf } from '@/components/storefront/shelf';
import { type ShopSearchParams, ShopView } from '@/components/storefront/shop-view';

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
  return <ShopView searchParams={searchParams} shelf={resolved.shelf} />;
}
