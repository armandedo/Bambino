import { describe, expect, it } from 'vitest';
import { breadcrumbJsonLd, jsonLdText, productJsonLd, storeJsonLd, websiteJsonLd } from './structured-data';

const product = {
  id: 'p1',
  slug: 'grinch-christmas-pajama',
  name: 'Grinch Christmas pajama',
  brand: 'Bambino',
  description: 'A two-piece Christmas outfit.',
  material: null,
  images: [{ url: 'https://media.example/grinch.jpg' }],
  variants: [
    {
      sku: 'GR-1824',
      color: 'Red',
      inStock: true,
      price: { amount: 10000, currency: 'RWF' },
      size: { code: '18-24M', label: '18-24 months' },
    },
    {
      sku: 'GR-1218',
      color: 'Red',
      inStock: false,
      price: { amount: 10000, currency: 'RWF' },
      size: { code: '12-18M', label: '12-18 months' },
    },
  ],
};

describe('structured data', () => {
  it('describes the store with only confirmed facts: Kibagabaga address, Kigali, mobile money', () => {
    const store = storeJsonLd();
    expect(store['@type']).toBe('ClothingStore');
    expect(store.address).toMatchObject({
      streetAddress: 'KG 354 St, Kibagabaga',
      addressLocality: 'Kigali',
    });
    expect(store.areaServed).toEqual({ '@type': 'City', name: 'Kigali' });
    // E-Cash is a mobile wallet; plain cash is not accepted.
    expect(String(store.paymentAccepted).split(', ')).not.toContain('Cash');
    for (const unconfirmed of [
      'telephone',
      'openingHours',
      'openingHoursSpecification',
      'aggregateRating',
      'review',
    ]) {
      expect(store).not.toHaveProperty(unconfirmed);
    }
  });

  it('offers the site search to search engines', () => {
    expect(websiteJsonLd().potentialAction).toMatchObject({
      target: { urlTemplate: expect.stringMatching(/\/\?q=\{search_term_string\}$/) },
    });
  });

  it('lists each variant with its SKU, size, price in RWF and real availability, and the age range', () => {
    const data = productJsonLd(product);
    expect(data['@type']).toBe('ProductGroup');
    expect(data.variesBy).toEqual(['https://schema.org/size']);
    expect(data.audience).toEqual({ '@type': 'PeopleAudience', suggestedMinAge: 1, suggestedMaxAge: 2 });
    expect(data.hasVariant).toEqual([
      expect.objectContaining({
        sku: 'GR-1824',
        size: '18-24 months',
        offers: expect.objectContaining({
          price: 10000,
          priceCurrency: 'RWF',
          availability: 'https://schema.org/InStock',
        }),
      }),
      expect.objectContaining({
        sku: 'GR-1218',
        offers: expect.objectContaining({ availability: 'https://schema.org/OutOfStock' }),
      }),
    ]);
    expect(data).not.toHaveProperty('aggregateRating');
  });

  it('numbers breadcrumbs from 1 with absolute addresses', () => {
    const trail = breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Baby', path: '/baby' },
    ]);
    expect(trail.itemListElement).toEqual([
      expect.objectContaining({
        position: 1,
        name: 'Home',
        item: expect.stringMatching(/^https?:\/\/.+\/$/),
      }),
      expect.objectContaining({ position: 2, name: 'Baby', item: expect.stringMatching(/\/baby$/) }),
    ]);
  });

  it('cannot be broken out of its script tag', () => {
    expect(jsonLdText({ name: '</script><script>alert(1)</script>' })).not.toContain('<');
  });
});
