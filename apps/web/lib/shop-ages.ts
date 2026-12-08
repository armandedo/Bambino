/**
 * The five ages families shop by on the storefront. Each one gathers the size codes it covers, so "Kids" finds
 * every size from 5-6Y to 12-13Y in one go. Each age is a shop path (/baby). The finer age groups in
 * @bambino/config stay as they are for the size finder; older links such as /shop?age=toddler are redirected to
 * the age that holds them (lib/shop-url.ts).
 */
export interface ShopAge {
  slug: string;
  label: string;
  ages: string;
  sizeCodes: readonly string[];
}

export const SHOP_AGES: readonly ShopAge[] = [
  {
    slug: 'newborn',
    label: 'Newborn',
    ages: '0 to 3 months',
    sizeCodes: ['0-3M'],
  },
  {
    slug: 'baby',
    label: 'Baby',
    ages: '3 to 24 months',
    sizeCodes: ['3-6M', '6-9M', '9-12M', '12-18M', '18-24M'],
  },
  {
    slug: 'little-kids',
    label: 'Little kids',
    ages: '2 to 4 years',
    sizeCodes: ['2-3Y', '3-4Y', '4-5Y'],
  },
  {
    slug: 'kids',
    label: 'Kids',
    ages: '5 to 12 years',
    sizeCodes: ['5-6Y', '6-7Y', '7-8Y', '8-9Y', '9-10Y', '10-11Y', '11-12Y', '12-13Y'],
  },
  {
    slug: 'teens',
    label: 'Teens',
    ages: '13 to 17 years',
    sizeCodes: ['13-14Y', '14-15Y', '15-16Y', '16-17Y', '17-18Y'],
  },
];

export function shopAgeBySlug(slug: string | undefined): ShopAge | undefined {
  return slug ? SHOP_AGES.find((age) => age.slug === slug) : undefined;
}

/**
 * The age a product is shelved under in its breadcrumb: the one holding most of its sizes, the younger one on a
 * tie. Undefined when none of its sizes belongs to a shop age.
 */
export function productShopAge(sizeCodes: readonly string[]): ShopAge | undefined {
  let best: ShopAge | undefined;
  let bestCount = 0;
  for (const age of SHOP_AGES) {
    const count = sizeCodes.filter((code) => age.sizeCodes.includes(code)).length;
    if (count > bestCount) {
      best = age;
      bestCount = count;
    }
  }
  return best;
}
