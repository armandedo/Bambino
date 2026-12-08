import type { Metadata } from 'next';
import { describe, expect, it } from 'vitest';
import { SHOP_AGES } from './shop-ages';
import { type IndexedProduct, type ShopIndex, buildShopIndex } from './shop-index';
import {
  DESCRIPTION_MAX,
  TITLE_MAX,
  fitMetadata,
  productMetadata,
  shelfMetadata,
  siteDefaults,
} from './shop-seo';

/**
 * A guard on every title and description the shop generates: a title over 60 characters with " | Bambino" after
 * it, or a description over 155, fails the build. The catalogues below range from empty to every age and every
 * category, with names far longer than any real one, so a new wording rule cannot slip past.
 */
const SUFFIX = ' | Bambino';
const LONG = 'Organic Cotton Long Sleeve Ribbed Wrap Bodysuit With Envelope Shoulders And Popper Fastening';

const CATEGORIES = [
  ...[
    'bodysuits',
    'rompers',
    'shirts',
    'trousers',
    'dresses',
    'sleepwear',
    'outerwear',
    'accessories',
    'shoes',
  ].map((slug) => ({ slug, name: slug[0]?.toUpperCase() + slug.slice(1) })),
  // A category added in the admin later, with no wording of its own and a very long name.
  { slug: 'swimwear', name: 'Swimwear, Sun Hats, Rash Vests And Everything Else For The Pool And Beach' },
];

const ALL_SIZES = SHOP_AGES.flatMap((age) => age.sizeCodes);

function product(slug: string, category: string, sizes: readonly string[]): IndexedProduct {
  return {
    slug,
    category: { slug: category },
    variants: sizes.map((code) => ({ inStock: true, size: { code } })),
  };
}

/** Four products per age group in every category: every shelf indexed, every age named. */
function everything(): ShopIndex {
  return buildShopIndex(
    CATEGORIES.flatMap((category) =>
      SHOP_AGES.flatMap((age) =>
        [1, 2, 3, 4].map((n) => product(`${category.slug}-${age.slug}-${n}`, category.slug, age.sizeCodes)),
      ),
    ),
  );
}

const CATALOGUES: Record<string, ShopIndex | undefined> = {
  'no catalogue (API down)': undefined,
  'empty shop': buildShopIndex([]),
  'baby only': buildShopIndex(
    ['a', 'b', 'c', 'd'].map((slug) => product(slug, 'sleepwear', ['0-3M', '3-6M', '18-24M'])),
  ),
  'baby and a few older': buildShopIndex([
    ...['a', 'b', 'c', 'd'].map((slug) => product(slug, 'bodysuits', ['0-3M', '6-9M'])),
    ...['e', 'f', 'g'].map((slug) => product(slug, 'trousers', ['2-3Y', '3-4Y'])),
  ]),
  'one product in every size': buildShopIndex([product('all', 'swimwear', ALL_SIZES)]),
  'every age, every category': everything(),
};

function titleOf(meta: Metadata): string | undefined {
  return typeof meta.title === 'string' ? meta.title : undefined;
}

function expectFits(meta: Metadata, where: string) {
  const title = titleOf(meta);
  if (title !== undefined) {
    expect(title, where).not.toBe('');
    expect(`${title}${SUFFIX}`.length, `${where}: "${title}${SUFFIX}"`).toBeLessThanOrEqual(TITLE_MAX);
  }
  if (typeof meta.description === 'string') {
    expect(meta.description.length, `${where}: "${meta.description}"`).toBeLessThanOrEqual(DESCRIPTION_MAX);
  }
}

describe('every generated title and description fits a search result', () => {
  for (const [name, index] of Object.entries(CATALOGUES)) {
    it(`shelves, size guide and site defaults: ${name}`, () => {
      expectFits(shelfMetadata(index, CATEGORIES), `${name} /`);
      for (const age of SHOP_AGES) {
        expectFits(shelfMetadata(index, CATEGORIES, age), `${name} /${age.slug}`);
        for (const category of CATEGORIES) {
          expectFits(
            shelfMetadata(index, CATEGORIES, age, category),
            `${name} /${age.slug}/${category.slug}`,
          );
        }
      }
      for (const category of CATEGORIES) {
        expectFits(shelfMetadata(index, CATEGORIES, undefined, category), `${name} /${category.slug}`);
      }
      expectFits(fitMetadata(index), `${name} /fit`);

      // The site-wide default title stands alone (no " | Bambino" is added to it).
      const defaults = siteDefaults(index);
      expect(defaults.title.length, defaults.title).toBeLessThanOrEqual(TITLE_MAX);
      expect(defaults.description.length, defaults.description).toBeLessThanOrEqual(DESCRIPTION_MAX);
    });
  }

  it('product pages, whatever the name, description and sizes', () => {
    const names = [
      'Bibs',
      'Grinch Christmas pajama',
      LONG.slice(0, 49),
      LONG.slice(0, 50),
      LONG,
      LONG.replace(/ /g, ''),
    ];
    const descriptions = [
      null,
      '',
      'Soft',
      'A red and green Christmas pyjama set. Soft cotton for cosy nights.',
      `${LONG}. ${LONG}. ${LONG}.`,
      LONG.repeat(4),
      LONG.replace(/ /g, '').repeat(4),
    ];
    const sizeSets = [[], ['18-24M'], ['0-3M', '2-3Y'], ALL_SIZES];
    for (const name of names) {
      for (const description of descriptions) {
        for (const sizes of sizeSets) {
          const meta = productMetadata({
            slug: 'x',
            name,
            description,
            variants: sizes.map((code) => ({ size: { code } })),
          });
          expectFits(meta, `product "${name}" / "${description}" / ${sizes.join(',')}`);
        }
      }
    }
  });
});
