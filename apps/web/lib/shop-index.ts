import { SHOP_AGES } from './shop-ages';
import { type ShopShelf, shopPath } from './shop-url';

/**
 * Which shelves have clothes on them right now. A product counts on a shelf when one of its variants is in stock
 * in a size of that shelf's age (the same rule as the shop's own size and stock filters). From this alone, with
 * no hand-kept list: empty shelves are noindexed, left out of the sitemap and hidden from the tabs, and come back
 * by themselves when stock arrives.
 */
export interface IndexedProduct {
  slug: string;
  category: { slug: string };
  variants: readonly { inStock: boolean; size: { code: string } }[];
}

export interface ShelfStock {
  /** In-stock products on the shelf. */
  count: number;
  /** The in-stock sizes on the shelf. */
  sizeCodes: string[];
}

export interface ShopIndex {
  /** Keyed by the shelf's path: /, /baby, /sleepwear, /baby/sleepwear. */
  shelves: Record<string, ShelfStock>;
  /** Every product the shop sells, in stock or sold out (sold-out products keep their page). */
  productSlugs: string[];
}

/** An age-and-category page needs this many products to be indexed; below it, its canonical is the category. */
export const MIN_AGE_CATEGORY_PRODUCTS = 4;

/**
 * An age group needs this many in-stock products before it is named in titles and its age page is indexed. Below
 * it the age page stays in the shop's tabs for shoppers, but is noindexed and left out of the sitemap.
 */
export const MIN_AGE_PRODUCTS = 4;

/** index; empty (nothing in stock); thin (age and category, too few: canonical is the category); held (age, too few). */
export type ShelfIndexing = 'index' | 'empty' | 'thin' | 'held';

export function buildShopIndex(products: readonly IndexedProduct[]): ShopIndex {
  const shelves = new Map<string, { count: number; sizes: Set<string> }>();
  const add = (path: string, sizes: readonly string[]) => {
    const shelf = shelves.get(path) ?? { count: 0, sizes: new Set<string>() };
    shelf.count += 1;
    for (const size of sizes) shelf.sizes.add(size);
    shelves.set(path, shelf);
  };
  for (const product of products) {
    const sizes = product.variants.filter((variant) => variant.inStock).map((variant) => variant.size.code);
    if (sizes.length === 0) continue;
    const category = product.category.slug;
    add('/', sizes);
    add(shopPath({ category }), sizes);
    for (const age of SHOP_AGES) {
      const inAge = sizes.filter((code) => age.sizeCodes.includes(code));
      if (inAge.length === 0) continue;
      add(shopPath({ age: age.slug }), inAge);
      add(shopPath({ age: age.slug, category }), inAge);
    }
  }
  return {
    shelves: Object.fromEntries(
      [...shelves].map(([path, shelf]) => [path, { count: shelf.count, sizeCodes: [...shelf.sizes] }]),
    ),
    productSlugs: products.map((product) => product.slug),
  };
}

export function shelfStock(index: ShopIndex, shelf: ShopShelf): ShelfStock {
  return index.shelves[shopPath(shelf)] ?? { count: 0, sizeCodes: [] };
}

/**
 * How search engines should treat a shelf: `index`, `empty` (noindex, out of the sitemap and the tabs), `thin`
 * (an age-and-category page with too few products: its canonical is the category page) or `held` (an age page
 * with too few products: noindex and out of the sitemap, but still in the tabs). The home page is always indexed.
 */
export function shelfIndexing(index: ShopIndex, shelf: ShopShelf): ShelfIndexing {
  if (!shelf.age && !shelf.category) return 'index';
  const { count } = shelfStock(index, shelf);
  if (count === 0) return 'empty';
  if (shelf.age && shelf.category && count < MIN_AGE_CATEGORY_PRODUCTS) return 'thin';
  if (shelf.age && !shelf.category && count < MIN_AGE_PRODUCTS) return 'held';
  return 'index';
}

/**
 * The sizes a title may speak of: those of age groups with at least MIN_AGE_PRODUCTS in-stock products. Three
 * pairs of 2 to 4 year trousers do not make the shop "Baby & Little Kids". When no age group qualifies, all sizes.
 */
export function titleSizeCodes(index: ShopIndex, sizeCodes: readonly string[]): string[] {
  const named = SHOP_AGES.filter((age) => shelfStock(index, { age: age.slug }).count >= MIN_AGE_PRODUCTS);
  const kept = sizeCodes.filter((code) => named.some((age) => age.sizeCodes.includes(code)));
  return kept.length > 0 ? kept : [...sizeCodes];
}
