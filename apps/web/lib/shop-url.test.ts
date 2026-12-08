import { describe, expect, it } from 'vitest';
import {
  activeFilterCount,
  legacyShopRedirect,
  readShopPath,
  readShopState,
  shopHref,
  shopPath,
  toAmount,
} from './shop-url';

describe('readShopState', () => {
  it('keeps every filter the shop understands', () => {
    expect(
      readShopState({
        q: ' romper ',
        age: 'baby',
        category: 'sleepwear',
        size: '3-6M',
        min: '2000',
        max: '9000',
        stock: 'all',
        sort: 'PRICE_ASC',
        after: 'abc',
        page: '2',
      }),
    ).toEqual({
      q: 'romper',
      age: 'baby',
      category: 'sleepwear',
      size: '3-6M',
      min: '2000',
      max: '9000',
      stock: 'all',
      sort: 'PRICE_ASC',
      after: 'abc',
      page: '2',
    });
  });

  it('drops values it does not understand', () => {
    const state = readShopState({ stock: 'none', sort: 'CHEAPEST', min: '-5', max: '12.5', page: '3' });
    expect(state.stock).toBeUndefined();
    expect(state.sort).toBeUndefined();
    expect(state.min).toBeUndefined();
    expect(state.max).toBeUndefined();
    // A page number means nothing without the cursor it belongs to.
    expect(state.page).toBeUndefined();
  });

  it('treats the default sort as no sort, and takes the first of a repeated parameter', () => {
    expect(readShopState({ sort: 'NEWEST', q: ['hat', 'sock'] })).toMatchObject({
      sort: undefined,
      q: 'hat',
    });
  });
});
describe('shopHref', () => {
  it('is the home page when nothing is chosen', () => {
    expect(shopHref({})).toBe('/');
  });

  it('puts the age and the category in the path, age first, and the rest in the query', () => {
    expect(shopHref({ q: 'romper', age: 'baby', sort: 'PRICE_ASC' }, { size: '3-6M' })).toBe(
      '/baby?q=romper&size=3-6M&sort=PRICE_ASC',
    );
    expect(shopHref({ category: 'sleepwear', age: 'baby' })).toBe('/baby/sleepwear');
    expect(shopHref({ category: 'sleepwear', min: '1000' })).toBe('/sleepwear?min=1000');
  });

  it('removes a filter that is set to undefined', () => {
    expect(shopHref({ q: 'romper', size: '3-6M' }, { size: undefined })).toBe('/?q=romper');
    expect(shopHref({ age: 'baby', category: 'sleepwear' }, { category: undefined })).toBe('/baby');
  });

  it('goes back to the first page when a filter changes', () => {
    expect(shopHref({ age: 'baby', after: 'abc', page: '2' }, { stock: 'all' })).toBe('/baby?stock=all');
  });

  it('keeps the filters when moving to the next page', () => {
    expect(shopHref({ age: 'baby', max: '9000' }, { after: 'abc', page: '2' })).toBe(
      '/baby?max=9000&after=abc&page=2',
    );
  });

  it('round-trips the query through readShopState', () => {
    const href = shopHref({ q: 'two words', min: '1000', stock: 'all' });
    const params = Object.fromEntries(new URLSearchParams(href.split('?')[1]));
    expect(shopHref(readShopState(params))).toBe(href);
  });
});

describe('shop paths', () => {
  const categories = ['sleepwear', 'dresses'];

  it('builds and reads the same shelves', () => {
    for (const shelf of [
      {},
      { age: 'baby' },
      { category: 'dresses' },
      { age: 'teens', category: 'sleepwear' },
    ]) {
      expect(readShopPath(shopPath(shelf), categories)).toEqual(shelf);
    }
  });

  it('is not a shop path for unknown names, a category first, or more than two parts', () => {
    expect(readShopPath('/help', categories)).toBeUndefined();
    expect(readShopPath('/sleepwear/baby', categories)).toBeUndefined();
    expect(readShopPath('/baby/hats', categories)).toBeUndefined();
    expect(readShopPath('/baby/sleepwear/extra', categories)).toBeUndefined();
  });

  it('reads an age before a category with the same name', () => {
    expect(readShopPath('/kids', ['kids'])).toEqual({ age: 'kids' });
  });
});

describe('legacyShopRedirect', () => {
  const moved = (path: string) => {
    const url = new URL(path, 'https://bambino.test');
    return legacyShopRedirect(url.pathname, url.searchParams);
  };

  it('moves /shop and its age and category to the clean path, keeping the other filters', () => {
    expect(moved('/shop')).toBe('/');
    expect(moved('/shop?category=dresses')).toBe('/dresses');
    expect(moved('/shop?age=baby&category=sleepwear&size=3-6M&sort=PRICE_ASC')).toBe(
      '/baby/sleepwear?size=3-6M&sort=PRICE_ASC',
    );
    expect(moved('/shop?q=romper')).toBe('/?q=romper');
    expect(moved('/?category=Dresses')).toBe('/dresses');
  });

  it('sends a finer age group from an older link to the shop age that holds it', () => {
    expect(moved('/shop?age=toddler')).toBe('/baby');
    expect(moved('/shop?age=preschool')).toBe('/little-kids');
    expect(moved('/shop?age=older-kids')).toBe('/kids');
  });

  it('drops an unknown age and a malformed category', () => {
    expect(moved('/shop?age=adults&category=a%20b')).toBe('/');
  });

  it('leaves current addresses alone', () => {
    expect(moved('/')).toBeUndefined();
    expect(moved('/?size=3-6M')).toBeUndefined();
    expect(moved('/baby?category=dresses')).toBeUndefined();
    expect(moved('/products/romper')).toBeUndefined();
  });
});

describe('filter helpers', () => {
  it('counts only the narrowing filters', () => {
    expect(activeFilterCount({ q: 'hat', age: 'baby', sort: 'PRICE_ASC' })).toBe(0);
    expect(activeFilterCount({ size: '3-6M', min: '1000', stock: 'all' })).toBe(3);
  });

  it('reads whole francs', () => {
    expect(toAmount('2500')).toBe(2500);
    expect(toAmount('')).toBeUndefined();
    expect(toAmount('2,500')).toBeUndefined();
  });
});
