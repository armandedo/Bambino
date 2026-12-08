import { describe, expect, it } from 'vitest';
import { productShopAge, shopAgeBySlug } from './shop-ages';

describe('shop ages', () => {
  it('finds only the five shop ages by slug', () => {
    expect(shopAgeBySlug('baby')?.label).toBe('Baby');
    expect(shopAgeBySlug('toddler')).toBeUndefined();
    expect(shopAgeBySlug(undefined)).toBeUndefined();
  });

  it('shelves a product under the age holding most of its sizes, the younger one on a tie', () => {
    expect(productShopAge(['6-9M', '9-12M'])?.slug).toBe('baby');
    expect(productShopAge(['0-3M', '3-6M'])?.slug).toBe('newborn');
    expect(productShopAge(['0-3M', '3-6M', '6-9M'])?.slug).toBe('baby');
    expect(productShopAge(['XL'])).toBeUndefined();
  });
});
