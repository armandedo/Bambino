import type { ProductSort } from '@bambino/api-client';
import { ageGroupBySlug } from '@bambino/config';
import { SHOP_AGES } from './shop-ages';

/**
 * The shop's addresses. A shelf (an age, a category, or an age then a category) is a clean path: /baby,
 * /sleepwear, /baby/sleepwear, and / for everything. What narrows a shelf further (search, size, price,
 * availability, sorting, paging) stays in the query, so a filtered page can be shared and bookmarked while search
 * engines see one canonical address per shelf. This file is the one place that reads and writes those addresses.
 */
export interface ShopState {
  q?: string | undefined;
  age?: string | undefined;
  category?: string | undefined;
  size?: string | undefined;
  /** Whole francs, kept as typed so the fields show what the shopper entered. */
  min?: string | undefined;
  max?: string | undefined;
  /** `all` also shows sold-out clothes. Anything else means in stock only. */
  stock?: string | undefined;
  sort?: string | undefined;
  /** Cursor of the page being shown, and its number for the "Page 2" label. */
  after?: string | undefined;
  page?: string | undefined;
}

/** The part of the shop state that lives in the path. */
export interface ShopShelf {
  age?: string | undefined;
  category?: string | undefined;
}

export const SHOP_SORTS: { value: ProductSort; label: string }[] = [
  { value: 'NEWEST', label: 'Newest' },
  { value: 'PRICE_ASC', label: 'Price: low to high' },
  { value: 'PRICE_DESC', label: 'Price: high to low' },
  { value: 'NAME_ASC', label: 'Name: A to Z' },
];

export const DEFAULT_SORT: ProductSort = 'NEWEST';
export const SHOP_PAGE_SIZE = 40;

/** Older links carried the shelf in the query too, so it is still read from there (see legacyShopRedirect). */
const KEYS = ['q', 'age', 'category', 'size', 'min', 'max', 'stock', 'sort', 'after', 'page'] as const;
/** What a current shop address carries in its query. */
export const SHOP_QUERY_KEYS = ['q', 'size', 'min', 'max', 'stock', 'sort', 'after', 'page'] as const;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function clean(value: string | string[] | null | undefined): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  const text = first?.trim();
  return text ? text : undefined;
}

/** Reads the shop state from a page's search params, dropping values the shop does not understand. */
export function readShopState(params: Record<string, string | string[] | undefined>): ShopState {
  const state: ShopState = {};
  for (const key of KEYS) state[key] = clean(params[key]);
  if (state.stock !== 'all') state.stock = undefined;
  if (!SHOP_SORTS.some((sort) => sort.value === state.sort) || state.sort === DEFAULT_SORT) {
    state.sort = undefined;
  }
  if (!isAmount(state.min)) state.min = undefined;
  if (!isAmount(state.max)) state.max = undefined;
  if (!state.after || !/^[1-9]\d{0,3}$/.test(state.page ?? '')) state.page = undefined;
  return state;
}

function isAmount(value: string | undefined): value is string {
  return value !== undefined && /^\d{1,9}$/.test(value);
}

/** A whole number of francs, or undefined when the field is empty. */
export function toAmount(value: string | undefined): number | undefined {
  return isAmount(value) ? Number(value) : undefined;
}

export function isShopAge(slug: string | undefined): boolean {
  return SHOP_AGES.some((age) => age.slug === slug);
}

/** The clean path of a shelf: the age first, then the category. */
export function shopPath(shelf: ShopShelf = {}): string {
  const parts = [shelf.age, shelf.category].filter(Boolean);
  return parts.length > 0 ? `/${parts.join('/')}` : '/';
}

/**
 * The shelf a path names, given the catalogue's category slugs, or undefined when it is not a shop path. An age
 * wins over a category with the same slug, and a category can only follow an age.
 */
export function readShopPath(pathname: string, categories: readonly string[]): ShopShelf | undefined {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return {};
  const [first, second] = parts;
  if (parts.length === 1 && first) {
    if (isShopAge(first)) return { age: first };
    if (categories.includes(first)) return { category: first };
  }
  if (parts.length === 2 && isShopAge(first) && second && categories.includes(second)) {
    return { age: first, category: second };
  }
  return undefined;
}

/** The shop address for a state. Changing any filter starts again from the first page. */
export function shopHref(state: ShopState, change: Partial<ShopState> = {}): string {
  const paging = 'after' in change ? {} : { after: undefined, page: undefined };
  const next: ShopState = { ...state, ...paging, ...change };
  const search = new URLSearchParams();
  for (const key of SHOP_QUERY_KEYS) {
    const value = next[key];
    if (value) search.set(key, value);
  }
  const path = shopPath(next);
  const text = search.toString();
  return text ? `${path}?${text}` : path;
}

/** How many of the shop's narrowing filters are on (search, tabs and sorting are not counted). */
export function activeFilterCount(state: ShopState): number {
  return [state.size, state.min, state.max, state.stock].filter(Boolean).length;
}

/** One of the five shop ages for an age slug from an older link: itself, or the age that holds a finer group. */
function shopAgeForLegacySlug(slug: string): string | undefined {
  if (isShopAge(slug)) return slug;
  const firstSize = ageGroupBySlug(slug)?.sizeCodes[0];
  return firstSize ? SHOP_AGES.find((age) => age.sizeCodes.includes(firstSize))?.slug : undefined;
}

/**
 * Where an address from before the clean shop paths lives now, or undefined when it is already current: /shop
 * and the home page with ?age= or ?category= move to the shelf's path, keeping the other filters. Unknown ages
 * are dropped; a category is only checked for shape here, and its page answers 404 if it does not exist.
 */
export function legacyShopRedirect(pathname: string, params: URLSearchParams): string | undefined {
  const legacyQuery = params.has('age') || params.has('category');
  if (pathname !== '/shop' && !(pathname === '/' && legacyQuery)) return undefined;
  const state = readShopState(Object.fromEntries(params));
  const age = state.age ? shopAgeForLegacySlug(state.age.toLowerCase()) : undefined;
  const category = state.category?.toLowerCase();
  return shopHref(
    {
      ...state,
      age,
      category: category && SLUG.test(category) && !isShopAge(category) ? category : undefined,
    },
    { after: state.after, page: state.page },
  );
}
