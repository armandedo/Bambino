import type { Metadata } from 'next';
import type { ShopAge } from './shop-ages';
import { type ShopIndex, shelfIndexing, shelfStock, titleSizeCodes } from './shop-index';
import { shopPath } from './shop-url';
import { type AgeSpan, ageSpan, spanAudience, spanProse, spanTitle } from './size-range';

/**
 * Titles and descriptions for the shop, written from what is in stock: today the catalogue is 0 to 24 months, so
 * every page speaks of baby clothes; when older sizes arrive the same rules say "Baby & Toddler", "Kids" and so on.
 * No delivery fee is stated anywhere (none is set yet).
 */
const BRAND_SUFFIX = ' | Bambino';
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;
const CLOSING = 'Delivery in Kigali, pay by mobile money.';

interface Category {
  slug: string;
  name: string;
}

/** How a category is named in titles and in sentences. Others use their catalogue name. */
const CATEGORY_WORDS: Record<string, { title: string; prose: string }> = {
  sleepwear: { title: 'Pyjamas & Sleepsuits', prose: 'pyjamas, sleepsuits and footed sleepers' },
  dresses: { title: 'Dresses', prose: 'dresses' },
  trousers: { title: 'Trousers & Shorts', prose: 'trousers and shorts' },
  shirts: { title: 'Tops & Shirts', prose: 'tops and shirts' },
  bodysuits: { title: 'Bodysuits', prose: 'bodysuits' },
  rompers: { title: 'Rompers', prose: 'rompers and one-piece outfits' },
  accessories: { title: 'Accessories', prose: 'hats, socks, bibs, blankets and more' },
  outerwear: { title: 'Jackets & Coats', prose: 'jackets and coats' },
  shoes: { title: 'Shoes', prose: 'shoes' },
};

/** The age pages' own nouns ("Newborn Baby Clothes") and the word used before a category ("Newborn Bodysuits"). */
const AGE_WORDS: Record<string, { page: string; prefix: string }> = {
  newborn: { page: 'Newborn Baby Clothes', prefix: 'Newborn' },
  baby: { page: 'Baby Clothes', prefix: 'Baby' },
  'little-kids': { page: 'Little Kids Clothes', prefix: 'Little Kids' },
  kids: { page: 'Kids Clothes', prefix: 'Kids' },
  teens: { page: 'Teen Clothes', prefix: 'Teen' },
};

function categoryWords(category: Category) {
  return CATEGORY_WORDS[category.slug] ?? { title: category.name, prose: category.name.toLowerCase() };
}

function ageWords(age: ShopAge) {
  return AGE_WORDS[age.slug] ?? { page: `${age.label} Clothes`, prefix: age.label };
}

/** Cuts a text to at most `max` characters, at a word where it can, ending with an ellipsis. */
function cut(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max - 1);
  const space = head.lastIndexOf(' ');
  return `${(space > max / 2 ? head.slice(0, space) : head).replace(/[\s,;:&|–-]+$/, '')}…`;
}

/**
 * The first title that fits in a search result with the brand after it. If none does (a very long product or
 * category name from the catalogue), the last is cut, so no title is ever over the limit.
 */
function fitTitle(...candidates: string[]): string {
  const fits = candidates.find((title) => (title + BRAND_SUFFIX).length <= TITLE_MAX);
  return fits ?? cut(candidates.at(-1) ?? '', TITLE_MAX - BRAND_SUFFIX.length);
}

/** The first description that fits; failing that the last, cut to fit. */
function fitDescription(...candidates: string[]): string {
  return (
    candidates.find((text) => text.length <= DESCRIPTION_MAX) ?? cut(candidates.at(-1) ?? '', DESCRIPTION_MAX)
  );
}

/** The categories with most products on a shelf, in lower case, for "trousers, sleepwear, accessories and more". */
function topCategories(index: ShopIndex, categories: readonly Category[], age: string | undefined): string {
  return categories
    .map((category) => ({ category, count: shelfStock(index, { age, category: category.slug }).count }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((item) => item.category.name.toLowerCase())
    .join(', ');
}

/**
 * The ages a shelf's title and description speak of. An age page speaks of its own sizes; every other shelf only
 * of age groups with enough products to be named (see titleSizeCodes).
 */
function shelfSpan(index: ShopIndex, age?: string, category?: string): AgeSpan | undefined {
  const { sizeCodes } = shelfStock(index, { age, category });
  return ageSpan(age ? sizeCodes : titleSizeCodes(index, sizeCodes));
}

/** The stocked span of the whole shop, for the home page, the size guide and the site-wide defaults. */
export function shopSpan(index: ShopIndex | undefined): AgeSpan | undefined {
  return index ? shelfSpan(index) : undefined;
}

/** Site-wide default title and description, used by pages that set none of their own. */
export function siteDefaults(index: ShopIndex | undefined): { title: string; description: string } {
  const span = shopSpan(index);
  if (!span) return { title: 'Bambino | Clothes in Kigali', description: `Bambino, Kigali. ${CLOSING}` };
  const audience = spanAudience(span);
  // The default title is shown as it is, without " | Bambino" after it.
  return {
    title: cut(`Bambino | ${audience} Clothes in Kigali`, TITLE_MAX),
    description: fitDescription(`${audience} clothes for ages ${spanProse(span)} at Bambino. ${CLOSING}`),
  };
}

/**
 * Title, description, canonical address and indexing of the home page or a shelf. Empty shelves are noindexed;
 * an age-and-category shelf with too few products points its canonical at its category. Search, filters, sorting
 * and paging never change any of this, so they never make a second indexable copy of a shelf.
 */
export function shelfMetadata(
  index: ShopIndex | undefined,
  categories: readonly Category[],
  age?: ShopAge,
  category?: Category,
): Metadata {
  const shelf = { age: age?.slug, category: category?.slug };
  const canonical = shopPath(shelf);
  if (!index) return { alternates: { canonical } };

  const indexing = shelfIndexing(index, shelf);
  const meta: Metadata = {
    alternates: { canonical: indexing === 'thin' ? shopPath({ category: shelf.category }) : canonical },
    ...(indexing === 'empty' || indexing === 'held' ? { robots: { index: false, follow: true } } : {}),
  };
  const span = shelfSpan(index, shelf.age, shelf.category) ?? ageSpan(age?.sizeCodes ?? []);

  if (!age && !category) {
    if (!span) return meta;
    const audience = spanAudience(span);
    const list = topCategories(index, categories, undefined);
    const opening = `Shop ${audience.toLowerCase()} clothes for ages ${spanProse(span)} at Bambino`;
    return {
      ...meta,
      title: fitTitle(`${audience} Clothes in Kigali, ${spanTitle(span)}`, `${audience} Clothes in Kigali`),
      description: fitDescription(`${opening}: ${list} and more. ${CLOSING}`, `${opening}. ${CLOSING}`),
    };
  }

  if (age && !category) {
    const noun = ageWords(age).page;
    const list = topCategories(index, categories, age.slug);
    const range = span ? `, ${spanTitle(span)}` : '';
    const opening = `Shop ${noun.toLowerCase()}${span ? ` for ages ${spanProse(span)}` : ''} at Bambino`;
    return {
      ...meta,
      title: fitTitle(`${noun}${range}`, noun),
      description: fitDescription(
        ...(list ? [`${opening}: ${list} and more. ${CLOSING}`] : []),
        `${opening}. ${CLOSING}`,
      ),
    };
  }

  const words = categoryWords(category as Category);
  if (!span) return { ...meta, title: fitTitle((category as Category).name) };
  const range = spanTitle(span);
  const who = age ? ageWords(age).prefix : spanAudience(span);
  const title = age
    ? fitTitle(`${who} ${words.title}, ${range}`, `${who} ${words.title}`)
    : fitTitle(
        `${who} ${words.title} in Kigali, ${range}`,
        `${who} ${words.title}, ${range}`,
        `${who} ${words.title}`,
      );
  return {
    ...meta,
    title,
    description: fitDescription(
      `Shop ${who.toLowerCase()} ${words.prose} for ages ${spanProse(span)} at Bambino. ${CLOSING}`,
      `Shop ${who.toLowerCase()} ${words.prose} at Bambino. ${CLOSING}`,
    ),
  };
}

/** The opening of a text, whole sentences while they fit, or cut at a word with an ellipsis. */
function opening(text: string, max: number): string {
  const sentences = text.trim().match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [];
  let out = '';
  for (const sentence of sentences) {
    if ((out + sentence).trim().length > max) break;
    out += sentence;
  }
  const whole = out.trim();
  if (whole) return /[.!?]$/.test(whole) ? whole : `${whole}.`;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
}

/** A product page: its name and stocked ages, the start of its description, and its one canonical address. */
export function productMetadata(product: {
  slug: string;
  name: string;
  description?: string | null;
  variants: readonly { size: { code: string } }[];
}): Metadata {
  const span = ageSpan(product.variants.map((variant) => variant.size.code));
  const delivery = ' Delivery in Kigali.';
  const description = product.description?.trim()
    ? fitDescription(`${opening(product.description, DESCRIPTION_MAX - delivery.length)}${delivery}`)
    : fitDescription(
        `${product.name}${span ? ` for ages ${spanProse(span)}` : ''} at Bambino. ${CLOSING}`,
        `${product.name} at Bambino. ${CLOSING}`,
        product.name,
      );
  return {
    title: span ? fitTitle(`${product.name}, ${spanTitle(span)}`, product.name) : fitTitle(product.name),
    description,
    alternates: { canonical: `/products/${product.slug}` },
  };
}

/** The size guide, described for the ages the shop actually stocks. */
export function fitMetadata(index: ShopIndex | undefined): Metadata {
  const span = shopSpan(index);
  const base: Metadata = { alternates: { canonical: '/fit' } };
  if (!span) {
    return {
      ...base,
      title: 'Size Guide',
      description: 'Answer a few questions about your child and get a size recommendation.',
    };
  }
  const audience = spanAudience(span);
  const who = span.to <= 24 ? 'baby' : 'child';
  return {
    ...base,
    title: fitTitle(`${audience} Size Guide, ${spanTitle(span)}`, `${audience} Size Guide`),
    description: fitDescription(
      `Answer a few questions about your ${who} and get a size recommendation. Bambino stocks sizes for ages ${spanProse(span)}.`,
    ),
  };
}
