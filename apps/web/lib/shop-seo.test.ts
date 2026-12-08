import type { Metadata } from 'next';
import { describe, expect, it } from 'vitest';
import { SHOP_AGES, shopAgeBySlug } from './shop-ages';
import { type IndexedProduct, buildShopIndex } from './shop-index';
import {
  DESCRIPTION_MAX,
  TITLE_MAX,
  fitMetadata,
  productMetadata,
  shelfMetadata,
  siteDefaults,
} from './shop-seo';

const CATEGORIES = ['bodysuits', 'rompers', 'shirts', 'trousers', 'dresses', 'sleepwear', 'accessories'].map(
  (slug) => ({ slug, name: slug[0]?.toUpperCase() + slug.slice(1) }),
);

function product(slug: string, category: string, sizes: string[]): IndexedProduct {
  return {
    slug,
    category: { slug: category },
    variants: sizes.map((code) => ({ inStock: true, size: { code } })),
  };
}

/** Baby sizes only: 0 to 24 months. */
const babyOnly = buildShopIndex([
  product('sleeper', 'sleepwear', ['0-3M', '3-6M']),
  product('pyjama', 'sleepwear', ['18-24M']),
  product('dress', 'dresses', ['12-18M', '18-24M']),
  product('trousers', 'trousers', ['6-9M', '9-12M']),
  ...['a', 'b', 'c', 'd'].map((slug) => product(slug, 'bodysuits', ['0-3M'])),
]);

/** The baby catalogue plus three products for 2 to 4 years: too few to name little kids anywhere. */
const withFewOlder = buildShopIndex([
  product('sleeper', 'sleepwear', ['0-3M', '3-6M']),
  product('pyjama', 'sleepwear', ['18-24M']),
  product('dress', 'dresses', ['12-18M', '18-24M']),
  product('trousers', 'trousers', ['6-9M', '9-12M']),
  ...['a', 'b', 'c', 'd'].map((slug) => product(slug, 'bodysuits', ['0-3M'])),
  ...['e', 'f', 'g'].map((slug) => product(slug, 'trousers', ['2-3Y', '3-4Y'])),
]);

/** The same with a fourth: now little kids are stocked well enough to be named. */
const withToddler = buildShopIndex([
  product('sleeper', 'sleepwear', ['0-3M', '3-6M']),
  product('pyjama', 'sleepwear', ['18-24M']),
  product('dress', 'dresses', ['12-18M', '18-24M']),
  product('trousers', 'trousers', ['6-9M', '9-12M']),
  ...['a', 'b', 'c', 'd'].map((slug) => product(slug, 'bodysuits', ['0-3M'])),
  ...['e', 'f', 'g', 'h'].map((slug) => product(slug, 'trousers', ['2-3Y', '3-4Y'])),
]);

function title(meta: Metadata): string {
  return String(meta.title);
}

describe('shop titles and descriptions', () => {
  it('describes a baby-only catalogue as baby clothes, never kids or teens', () => {
    const home = shelfMetadata(babyOnly, CATEGORIES);
    expect(title(home)).toBe('Baby Clothes in Kigali, 0–24 Months');
    expect(home.description).toBe(
      'Shop baby clothes for ages 0 to 24 months at Bambino: bodysuits, sleepwear, trousers and more. Delivery in Kigali, pay by mobile money.',
    );
    const dresses = CATEGORIES.find((item) => item.slug === 'dresses');
    expect(title(shelfMetadata(babyOnly, CATEGORIES, undefined, dresses))).toBe(
      'Baby Dresses in Kigali, 12–24 Months',
    );
    expect(title(fitMetadata(babyOnly))).toBe('Baby Size Guide, 0–24 Months');
    expect(siteDefaults(babyOnly).description).not.toMatch(/kid|teen|17/i);
  });

  it('does not name an age group with fewer than 4 products, and holds its age page', () => {
    expect(title(shelfMetadata(withFewOlder, CATEGORIES))).toBe('Baby Clothes in Kigali, 0–24 Months');
    expect(title(fitMetadata(withFewOlder))).toBe('Baby Size Guide, 0–24 Months');
    expect(siteDefaults(withFewOlder).title).toBe('Bambino | Baby Clothes in Kigali');
    const trousers = CATEGORIES.find((item) => item.slug === 'trousers');
    expect(title(shelfMetadata(withFewOlder, CATEGORIES, undefined, trousers))).toBe(
      'Baby Trousers & Shorts in Kigali, 6–12 Months',
    );
    const littleKids = shelfMetadata(withFewOlder, CATEGORIES, shopAgeBySlug('little-kids'));
    expect(littleKids.robots).toEqual({ index: false, follow: true });
    expect(littleKids.alternates?.canonical).toBe('/little-kids');
  });

  it('widens by itself when older sizes are stocked', () => {
    expect(title(shelfMetadata(withToddler, CATEGORIES))).toBe(
      'Baby & Little Kids Clothes in Kigali, 0–4 Years',
    );
    expect(title(fitMetadata(withToddler))).toBe('Baby & Little Kids Size Guide, 0–4 Years');
  });

  it('noindexes empty shelves and points thin age-and-category shelves at their category', () => {
    const teens = shelfMetadata(babyOnly, CATEGORIES, shopAgeBySlug('teens'));
    expect(teens.robots).toEqual({ index: false, follow: true });
    const sleepwear = CATEGORIES.find((item) => item.slug === 'sleepwear');
    const thin = shelfMetadata(babyOnly, CATEGORIES, shopAgeBySlug('baby'), sleepwear);
    expect(thin.alternates?.canonical).toBe('/sleepwear');
    expect(thin.robots).toBeUndefined();
    const bodysuits = CATEGORIES.find((item) => item.slug === 'bodysuits');
    const full = shelfMetadata(babyOnly, CATEGORIES, shopAgeBySlug('newborn'), bodysuits);
    expect(full.alternates?.canonical).toBe('/newborn/bodysuits');
    expect(title(full)).toBe('Newborn Bodysuits, 0–3 Months');
  });

  it('keeps every shelf title and description within search-result lengths', () => {
    for (const index of [babyOnly, withFewOlder, withToddler]) {
      const shelves = [
        shelfMetadata(index, CATEGORIES),
        ...SHOP_AGES.map((age) => shelfMetadata(index, CATEGORIES, age)),
        ...CATEGORIES.map((category) => shelfMetadata(index, CATEGORIES, undefined, category)),
        ...SHOP_AGES.flatMap((age) =>
          CATEGORIES.map((category) => shelfMetadata(index, CATEGORIES, age, category)),
        ),
      ];
      for (const meta of shelves) {
        expect(`${title(meta)} | Bambino`.length).toBeLessThanOrEqual(TITLE_MAX);
        expect((meta.description ?? '').length).toBeLessThanOrEqual(DESCRIPTION_MAX);
      }
    }
  });

  it('gives a product its ages, the start of its description and one canonical address', () => {
    const meta = productMetadata({
      slug: 'grinch-christmas-pajama',
      name: 'Grinch Christmas pajama',
      description:
        'A red and green Christmas pyjama set with a gnome print. Soft cotton for cosy nights. Machine washable at thirty degrees with similar colours, inside out, and tumble dry on a low setting only please.',
      variants: [{ size: { code: '18-24M' } }],
    });
    expect(title(meta)).toBe('Grinch Christmas pajama, 18–24 Months');
    expect(meta.description).toBe(
      'A red and green Christmas pyjama set with a gnome print. Soft cotton for cosy nights. Delivery in Kigali.',
    );
    expect(meta.alternates?.canonical).toBe('/products/grinch-christmas-pajama');
  });

  it('ends a short description that has no full stop with one', () => {
    const meta = productMetadata({ slug: 'bibs', name: 'Baby Bibs', description: 'Baby Bibs', variants: [] });
    expect(meta.description).toBe('Baby Bibs. Delivery in Kigali.');
  });
});
