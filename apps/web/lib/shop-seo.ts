import type { Metadata } from 'next';
import type { ShopAge } from './shop-ages';
import { shopPath } from './shop-url';

/**
 * Title, description and canonical address of a shop shelf. The canonical is always the clean path, so search,
 * filters, sorting and paging never make a second indexable copy of a shelf.
 */
export function shelfMetadata(
  age: ShopAge | undefined,
  category: { slug: string; name: string } | undefined,
): Metadata {
  const canonical = shopPath({ age: age?.slug, category: category?.slug });
  const what = category?.name.toLowerCase();
  if (!age && !category) return { alternates: { canonical } };
  const title = age ? `${age.label} ${what ?? 'clothes'}, ${age.ages}` : `Children's ${what ?? 'clothes'}`;
  const forWhom = age
    ? `${age.label.toLowerCase()} ${what ?? 'clothes'} (${age.ages})`
    : `${what} for babies, kids and teens`;
  return {
    title,
    description: `Shop ${forWhom} at Bambino. Delivery in Kigali, pay by mobile money.`,
    alternates: { canonical },
  };
}
