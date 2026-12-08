import { CatalogueFiltersQuery, type ProductFilter, ProductsQuery } from '@bambino/api-client';
import { EmptyState, MoneyText, buttonClasses } from '@bambino/ui';
import { X } from 'lucide-react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { ProductCard } from '@/components/product-card';
import { load } from '@/lib/api';
import { SHOP_AGES, shopAgeBySlug } from '@/lib/shop-ages';
import { shelfStock } from '@/lib/shop-index';
import { loadShopIndex } from '@/lib/shop-index-server';
import {
  DEFAULT_SORT,
  SHOP_PAGE_SIZE,
  SHOP_SORTS,
  type ShopShelf,
  type ShopState,
  readShopState,
  shopHref,
  toAmount,
} from '@/lib/shop-url';
import { displaySizeLabel } from '@/lib/size-label';
import { ageSpan, spanProse } from '@/lib/size-range';
import { FilterBar } from './filter-bar';
import { ShopTabs } from './shop-tabs';

export type ShopSearchParams = Promise<Record<string, string | string[] | undefined>>;

export const PRODUCT_GRID = 'grid grid-cols-2 gap-x-2.5 gap-y-5 md:grid-cols-4 md:gap-x-3 xl:grid-cols-5';

function Removable({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <li>
      <NextLink
        href={href}
        scroll={false}
        aria-label={`Remove filter: ${label}`}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent-soft py-1 pr-2.5 pl-3 text-sm font-medium"
      >
        {children}
        <X aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
      </NextLink>
    </li>
  );
}

/**
 * The shop: age tabs, category tabs, filters, sorting and the product grid, for the home page and every shelf
 * (/baby, /sleepwear, /baby/sleepwear). The shelf comes from the path, everything else from the query, so results
 * can be shared and survive a refresh.
 */
export async function ShopView({
  searchParams,
  shelf,
}: {
  searchParams: ShopSearchParams;
  shelf: ShopShelf;
}) {
  const raw: ShopState = { ...readShopState(await searchParams), age: shelf.age, category: shelf.category };
  const age = shopAgeBySlug(raw.age);
  const [filters, index] = await Promise.all([load(CatalogueFiltersQuery), loadShopIndex()]);
  const categories = filters.ok ? filters.data.categories : [];
  const allSizes = filters.ok ? [...filters.data.sizes].sort((a, b) => a.sortOrder - b.sortOrder) : [];
  const sizes = allSizes.filter((size) => !age || age.sizeCodes.includes(size.code));
  const category = categories.find((item) => item.slug === raw.category);
  const size = sizes.find((item) => item.code === raw.size);

  // What the page actually acts on: values that do not exist (an old link, a typo) are dropped, not shown.
  const state: ShopState = {
    ...raw,
    age: age?.slug,
    category: filters.ok ? category?.slug : raw.category,
    size: filters.ok ? size?.code : raw.size,
  };
  const minPrice = toAmount(state.min);
  const maxPrice = toAmount(state.max);
  const sort = SHOP_SORTS.find((item) => item.value === state.sort)?.value ?? DEFAULT_SORT;
  const page = state.page ? Number(state.page) : 1;

  const filter: ProductFilter = {
    oneTimeEligible: true,
    ...(state.q ? { search: state.q } : {}),
    ...(state.category ? { categorySlug: state.category } : {}),
    ...(state.size ? { sizeCodes: [state.size] } : age ? { sizeCodes: [...age.sizeCodes] } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(state.stock === 'all' ? {} : { inStockOnly: true }),
  };
  const products = await load(ProductsQuery, {
    filter,
    sort,
    first: SHOP_PAGE_SIZE,
    ...(state.after ? { after: state.after } : {}),
  });
  // An API failure goes to the error boundary as a 500, so search engines never see an error message as a page.
  if (!products.ok) throw products.error;

  const title = state.q
    ? `Results for “${state.q}”`
    : category && age
      ? `${age.label} ${category.name.toLowerCase()}`
      : (category?.name ?? (age ? `${age.label} clothes` : 'All clothes'));
  // Only shelves with clothes on them are offered (the one being viewed always is). They come back by themselves
  // when stock arrives. If the stock summary cannot be read, every shelf is offered.
  const hasStock = (shelf: { age?: string | undefined; category?: string | undefined }) =>
    !index || shelfStock(index, shelf).count > 0;
  const ageTabs = SHOP_AGES.filter((group) => group.slug === age?.slug || hasStock({ age: group.slug }));
  const categoryTabs = categories.filter(
    (item) => item.slug === state.category || hasStock({ age: state.age, category: item.slug }),
  );
  const stockedSpan = index ? ageSpan(shelfStock(index, {}).sizeCodes) : undefined;
  const allAges = stockedSpan ? spanProse(stockedSpan).replace(/^0 to /, 'Newborn to ') : 'Every size';
  const narrowed = Boolean(state.q || state.size || state.min || state.max || state.stock);
  const total = products.ok ? products.data.products.totalCount : 0;
  const items = products.ok ? products.data.products.edges : [];
  const pageInfo = products.ok ? products.data.products.pageInfo : null;

  return (
    <div className="retail-container flex flex-col pb-10">
      <ShopTabs
        label="Age groups"
        variant="underline"
        className="border-b border-border"
        activeKey={age?.slug ?? 'all'}
        tabs={[{ slug: undefined, label: 'All ages', ages: allAges }, ...ageTabs].map((group) => ({
          key: group.slug ?? 'all',
          href: shopHref(state, { age: group.slug, size: undefined }),
          label: group.label,
          detail: group.ages,
        }))}
      />

      {categories.length > 0 ? (
        <ShopTabs
          label="Categories"
          variant="pill"
          className="pt-2.5"
          activeKey={state.category ?? 'all'}
          tabs={[{ slug: undefined, name: 'All' }, ...categoryTabs].map((item) => ({
            key: item.slug ?? 'all',
            href: shopHref(state, { category: item.slug }),
            label: item.name,
          }))}
        />
      ) : null}

      <div className="flex flex-col gap-2.5 pt-3.5 pb-3">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-xl font-semibold tracking-[-0.01em]">{title}</h1>
          {products.ok ? (
            <p className="text-sm text-foreground-muted" role="status">
              {total} {total === 1 ? 'item' : 'items'}
              {page > 1 ? `, page ${page}` : ''}
            </p>
          ) : null}
        </div>
        <FilterBar
          state={state}
          sizes={sizes.map((item) => ({ code: item.code, label: displaySizeLabel(item.label) }))}
        />
        {narrowed ? (
          <ul aria-label="Filters in use" className="flex flex-wrap items-center gap-1.5">
            {state.q ? (
              <Removable href={shopHref(state, { q: undefined })} label={`search for ${state.q}`}>
                “{state.q}”
              </Removable>
            ) : null}
            {size ? (
              <Removable href={shopHref(state, { size: undefined })} label={`size ${size.code}`}>
                Size {displaySizeLabel(size.label)}
              </Removable>
            ) : null}
            {minPrice !== undefined ? (
              <Removable href={shopHref(state, { min: undefined })} label="lowest price">
                From <MoneyText value={{ amount: minPrice, currency: 'RWF' }} />
              </Removable>
            ) : null}
            {maxPrice !== undefined ? (
              <Removable href={shopHref(state, { max: undefined })} label="highest price">
                Up to <MoneyText value={{ amount: maxPrice, currency: 'RWF' }} />
              </Removable>
            ) : null}
            {state.stock ? (
              <Removable href={shopHref(state, { stock: undefined })} label="including sold out">
                Including sold out
              </Removable>
            ) : null}
            <li>
              <NextLink
                href={shopHref({ age: state.age, category: state.category, sort: state.sort })}
                scroll={false}
                className="inline-flex min-h-9 items-center rounded-md px-2 text-sm font-medium underline underline-offset-4"
              >
                Clear all
              </NextLink>
            </li>
          </ul>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title={narrowed ? 'No clothes match these filters' : 'Nothing here yet'}
          description={
            narrowed
              ? 'Try removing a filter or searching for something else.'
              : 'There are no clothes in this section right now. Try another age or category.'
          }
          action={
            <NextLink
              href={narrowed ? shopHref({ age: state.age, category: state.category }) : '/'}
              className={buttonClasses({ variant: 'outline' })}
            >
              {narrowed ? 'Clear filters' : 'See all clothes'}
            </NextLink>
          }
        />
      ) : (
        <>
          <ul className={PRODUCT_GRID}>
            {items.map(({ node }, index) => (
              <li key={node.id} className="min-w-0">
                <ProductCard product={node} priority={index < 5} />
              </li>
            ))}
          </ul>
          {pageInfo?.hasNextPage || state.after ? (
            <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-3 pt-8">
              {state.after ? (
                <NextLink href={shopHref(state)} className={buttonClasses({ variant: 'ghost' })}>
                  Back to first page
                </NextLink>
              ) : null}
              {pageInfo?.hasNextPage && pageInfo.endCursor ? (
                <NextLink
                  href={shopHref(state, { after: pageInfo.endCursor, page: String(page + 1) })}
                  className={buttonClasses({ variant: 'outline' })}
                >
                  Next page
                </NextLink>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
