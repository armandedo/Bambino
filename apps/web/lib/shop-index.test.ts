import { describe, expect, it } from 'vitest';
import { type IndexedProduct, buildShopIndex, shelfIndexing, shelfStock, titleSizeCodes } from './shop-index';

function product(slug: string, category: string, sizes: [string, boolean][]): IndexedProduct {
  return {
    slug,
    category: { slug: category },
    variants: sizes.map(([code, inStock]) => ({ inStock, size: { code } })),
  };
}

const index = buildShopIndex([
  product('sleeper', 'sleepwear', [
    ['0-3M', true],
    ['3-6M', true],
  ]),
  product('pyjama', 'sleepwear', [
    ['18-24M', true],
    ['2-3Y', false],
  ]),
  product('sold-out-dress', 'dresses', [['12-18M', false]]),
  ...['a', 'b', 'c', 'd'].map((slug) => product(slug, 'bodysuits', [['0-3M', true]])),
]);

describe('shop index', () => {
  it('counts in-stock products per shelf, with the in-stock sizes in that shelf', () => {
    expect(shelfStock(index, {})).toMatchObject({ count: 6 });
    expect(shelfStock(index, { category: 'sleepwear' }).count).toBe(2);
    expect(shelfStock(index, { age: 'baby', category: 'sleepwear' })).toEqual({
      count: 2,
      sizeCodes: ['3-6M', '18-24M'],
    });
    // A size that is sold out does not put a product on that age's shelf.
    expect(shelfStock(index, { age: 'little-kids' }).count).toBe(0);
  });

  it('keeps sold-out products in the product list (their pages stay up)', () => {
    expect(index.productSlugs).toContain('sold-out-dress');
    expect(shelfStock(index, { category: 'dresses' }).count).toBe(0);
  });

  it('holds empty shelves, thins small age-and-category shelves, and always indexes the home page', () => {
    expect(shelfIndexing(index, {})).toBe('index');
    expect(shelfIndexing(index, { category: 'dresses' })).toBe('empty');
    expect(shelfIndexing(index, { age: 'teens' })).toBe('empty');
    expect(shelfIndexing(index, { age: 'baby', category: 'sleepwear' })).toBe('thin');
    expect(shelfIndexing(index, { age: 'newborn', category: 'bodysuits' })).toBe('index');
    // A category on its own is indexed with a single product.
    expect(shelfIndexing(index, { category: 'sleepwear' })).toBe('index');
  });

  it('holds an age page with fewer than 4 products: noindexed, but not empty, so its tab stays', () => {
    expect(shelfStock(index, { age: 'baby' }).count).toBe(2);
    expect(shelfIndexing(index, { age: 'baby' })).toBe('held');
    expect(shelfIndexing(index, { age: 'newborn' })).toBe('index');
  });

  it('lets titles speak only of age groups with at least 4 products', () => {
    // Newborn has 5 products, baby 2: a title for this shop speaks of newborn sizes only.
    expect(titleSizeCodes(index, ['0-3M', '3-6M', '18-24M'])).toEqual(['0-3M']);
    // When no age group qualifies, every size is kept.
    expect(titleSizeCodes(index, ['3-6M', '18-24M'])).toEqual(['3-6M', '18-24M']);
  });
});
