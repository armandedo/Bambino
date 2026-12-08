import type { Metadata } from 'next';
import { resolveShelf } from '@/components/storefront/shelf';
import { type ShopSearchParams, ShopView } from '@/components/storefront/shop-view';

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
  return <ShopView searchParams={searchParams} shelf={resolved.shelf} />;
}
