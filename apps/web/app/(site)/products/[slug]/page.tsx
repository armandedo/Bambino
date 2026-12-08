import { ProductQuery, ProductsQuery } from '@bambino/api-client';
import { MoneyText } from '@bambino/ui';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import { AddToCart } from '@/components/add-to-cart';
import { JsonLd } from '@/components/json-ld';
import { ProductCard } from '@/components/product-card';
import { ProductChoiceProvider } from '@/components/storefront/product-choice';
import { ProductGallery } from '@/components/storefront/product-gallery';
import { PRODUCT_GRID } from '@/components/storefront/shop-view';
import { load } from '@/lib/api';
import { productShopAge } from '@/lib/shop-ages';
import { productMetadata } from '@/lib/shop-seo';
import { breadcrumbJsonLd, productJsonLd } from '@/lib/structured-data';
import { shopPath } from '@/lib/shop-url';

type Params = Promise<{ slug: string }>;

const CRUMB = 'rounded-sm underline underline-offset-4 hover:text-foreground';
const MORE_COUNT = 5;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await load(ProductQuery, { slug });
  const product = result.ok ? result.data.product : null;
  if (!product) return { title: 'Product' };
  // One address per product, whatever shelf it was reached from.
  return productMetadata(product);
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await load(ProductQuery, { slug });
  // Real status codes for search engines: an API failure is a 500 (temporary, through the error boundary), an
  // unknown or deleted product a 404. Neither may stream as a 200 page, so this route has no loading.tsx.
  if (!result.ok) throw result.error;
  const product = result.data.product;
  if (!product) notFound();

  // More to browse from the same shelf. If this read fails the product page still stands on its own.
  const related = await load(ProductsQuery, {
    filter: { oneTimeEligible: true, inStockOnly: true, categorySlug: product.category.slug },
    first: MORE_COUNT + 1,
  });
  const more = related.ok
    ? related.data.products.edges
        .map((edge) => edge.node)
        .filter((item) => item.id !== product.id)
        .slice(0, MORE_COUNT)
    : [];

  const details = [
    { label: 'Material', value: product.material },
    { label: 'Care', value: product.careInstructions },
    { label: 'Sustainability', value: product.sustainabilityInfo },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value?.trim()));
  const prices = new Set(product.variants.map((variant) => variant.price.amount));
  // The breadcrumb follows the shop paths: Home > Baby > Sleepwear > product.
  const age = productShopAge(product.variants.map((variant) => variant.size.code));
  const shelfHref = shopPath({ age: age?.slug, category: product.category.slug });
  const crumbs = [
    { href: '/', label: 'Home' },
    ...(age ? [{ href: shopPath({ age: age.slug }), label: age.label }] : []),
    { href: shelfHref, label: product.category.name },
  ];
  // "More in" lists the whole category, not one age of it.
  const categoryHref = shopPath({ category: product.category.slug });

  return (
    <div className="retail-container flex flex-col gap-4 pt-3 pb-10 md:pt-4">
      <JsonLd
        data={[
          productJsonLd(product),
          breadcrumbJsonLd([
            ...crumbs.map((crumb) => ({ name: crumb.label, path: crumb.href })),
            { name: product.name, path: `/products/${product.slug}` },
          ]),
        ]}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-foreground-muted">
        <ol className="flex flex-wrap items-center gap-x-2">
          {crumbs.map((crumb) => (
            <Fragment key={crumb.href}>
              <li>
                <NextLink href={crumb.href} className={CRUMB}>
                  {crumb.label}
                </NextLink>
              </li>
              <li aria-hidden="true">/</li>
            </Fragment>
          ))}
          <li aria-current="page" className="text-foreground">
            {product.name}
          </li>
        </ol>
      </nav>

      <ProductChoiceProvider>
        <div className="grid gap-5 md:grid-cols-2 md:gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
          <ProductGallery
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              images: product.images,
              priceFrom: product.priceFrom,
            }}
          />

          <div className="flex flex-col gap-5 lg:max-w-[32rem]">
            <div className="flex flex-col gap-1">
              {product.brand ? <p className="text-sm text-foreground-muted">{product.brand}</p> : null}
              <h1 className="text-2xl leading-tight font-semibold tracking-[-0.015em]">{product.name}</h1>
              {product.priceFrom ? (
                <p className="mt-1 text-xl font-semibold">
                  {prices.size > 1 ? (
                    <span className="text-[15px] font-normal text-foreground-muted">From </span>
                  ) : null}
                  <MoneyText value={product.priceFrom} />
                </p>
              ) : null}
            </div>

            <AddToCart
              variants={product.variants}
              oneTimeEligible={product.oneTimeEligible}
              images={product.images}
            />

            <p className="border-t border-border pt-4 text-[15px] text-foreground-muted">
              Delivery options and your total are shown before you pay.{' '}
              <NextLink
                href="/delivery-returns"
                className="rounded-sm font-medium text-foreground underline underline-offset-4"
              >
                Delivery and returns
              </NextLink>
            </p>

            {product.description ? (
              <div className="border-t border-border pt-4">
                <h2 className="mb-1.5 text-[15px] font-semibold">About this piece</h2>
                <p className="text-[15px] leading-relaxed text-foreground-muted">{product.description}</p>
              </div>
            ) : null}

            {details.length > 0 ? (
              <dl className="flex flex-col gap-2.5 border-t border-border pt-4 text-[15px]">
                {details.map((row) => (
                  <div key={row.label} className="grid grid-cols-[7.5rem_1fr] gap-2">
                    <dt className="font-semibold">{row.label}</dt>
                    <dd className="text-foreground-muted">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </div>
      </ProductChoiceProvider>

      {more.length > 0 ? (
        <section aria-labelledby="more" className="mt-6 border-t border-border pt-5">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 id="more" className="text-lg font-semibold">
              More in {product.category.name}
            </h2>
            <NextLink href={categoryHref} className="text-sm font-medium underline underline-offset-4">
              See all
            </NextLink>
          </div>
          <ul className={PRODUCT_GRID}>
            {more.map((item) => (
              <li key={item.id} className="min-w-0">
                <ProductCard product={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
