import { CURRENCY_EXPONENTS, isCurrencyCode } from '@bambino/utils';
import { displaySizeLabel } from './size-label';
import { ageSpan } from './size-range';
import { absoluteUrl } from './site-url';

/**
 * Schema.org structured data (JSON-LD) for search engines. Only facts the owner has confirmed are stated:
 * address, service area and payment methods (2026-12-08). Opening hours, telephone, ratings, reviews, delivery
 * fees and the returns policy are left out until they are confirmed; add them here when they are.
 */
export const BUSINESS = {
  name: 'Bambino',
  streetAddress: 'KG 354 St, Kibagabaga',
  locality: 'Kigali',
  country: 'RW',
  areaServed: 'Kigali',
  paymentAccepted: 'MTN Mobile Money, Airtel Money, E-Cash',
  currency: 'RWF',
} as const;

type Json = Record<string, unknown>;

/** A stored amount (minor units: RWF 7,000 is 7000) as the decimal price schema.org expects. */
function decimalPrice(money: { amount: number; currency: string }): number {
  const exponent = isCurrencyCode(money.currency) ? CURRENCY_EXPONENTS[money.currency] : 0;
  return money.amount / 10 ** exponent;
}

/** The shop itself: a clothing store in Kibagabaga delivering in Kigali. For the home page. */
export function storeJsonLd(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    '@id': absoluteUrl('/#store'),
    name: BUSINESS.name,
    url: absoluteUrl('/'),
    logo: absoluteUrl('/brand/bambino-logo.svg'),
    image: absoluteUrl('/brand/bambino-logo.svg'),
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS.streetAddress,
      addressLocality: BUSINESS.locality,
      addressCountry: BUSINESS.country,
    },
    areaServed: { '@type': 'City', name: BUSINESS.areaServed },
    paymentAccepted: BUSINESS.paymentAccepted,
    currenciesAccepted: BUSINESS.currency,
  };
}

/** The website with its search box, so a search engine can offer it. For the home page. */
export function websiteJsonLd(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': absoluteUrl('/#website'),
    name: BUSINESS.name,
    url: absoluteUrl('/'),
    publisher: { '@id': absoluteUrl('/#store') },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/')}?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** A trail of pages, the last being the current one. */
export function breadcrumbJsonLd(crumbs: readonly { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, position) => ({
      '@type': 'ListItem',
      position: position + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

interface ProductForJsonLd {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  material: string | null;
  images: readonly { url: string }[];
  variants: readonly {
    sku: string;
    color: string;
    inStock: boolean;
    price: { amount: number; currency: string };
    size: { code: string; label: string };
  }[];
}

/**
 * A product and each of its sellable variants (one size and colour each, with its own SKU, price and
 * availability). Sold-out variants say OutOfStock rather than disappearing. The age range comes from the sizes.
 */
export function productJsonLd(product: ProductForJsonLd): Json {
  const url = absoluteUrl(`/products/${product.slug}`);
  const images = product.images.map((image) => image.url);
  const span = ageSpan(product.variants.map((variant) => variant.size.code));
  const audience = span
    ? {
        '@type': 'PeopleAudience',
        suggestedMinAge: Math.round((span.from / 12) * 100) / 100,
        suggestedMaxAge: Math.round((span.to / 12) * 100) / 100,
      }
    : undefined;
  const sizes = new Set(product.variants.map((variant) => variant.size.code));
  const colors = new Set(product.variants.map((variant) => variant.color));
  const variesBy = ['https://schema.org/size', 'https://schema.org/color'].filter((property) =>
    property.endsWith('size') ? sizes.size > 1 : colors.size > 1,
  );
  return {
    '@context': 'https://schema.org',
    '@type': 'ProductGroup',
    '@id': `${url}#product`,
    productGroupID: product.slug,
    name: product.name,
    description: product.description,
    url,
    ...(images.length > 0 ? { image: images } : {}),
    brand: { '@type': 'Brand', name: product.brand },
    ...(product.material ? { material: product.material } : {}),
    ...(audience ? { audience } : {}),
    ...(variesBy.length > 0 ? { variesBy } : {}),
    hasVariant: product.variants.map((variant) => ({
      '@type': 'Product',
      sku: variant.sku,
      name: `${product.name}, ${variant.color}, ${displaySizeLabel(variant.size.label)}`,
      ...(images.length > 0 ? { image: images[0] } : {}),
      color: variant.color,
      size: displaySizeLabel(variant.size.label),
      offers: {
        '@type': 'Offer',
        url,
        price: decimalPrice(variant.price),
        priceCurrency: variant.price.currency,
        availability: variant.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        seller: { '@id': absoluteUrl('/#store') },
      },
    })),
  };
}

/** The script tag text: JSON with "<" escaped so no value can close the tag. */
export function jsonLdText(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
