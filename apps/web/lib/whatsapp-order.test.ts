import { describe, expect, it } from 'vitest';
import { type OrderBag, whatsAppOrderHref, whatsAppOrderMessage } from './whatsapp-order';

const bag: OrderBag = {
  items: [
    {
      quantity: 2,
      lineTotal: { amount: 14000, currency: 'RWF' },
      product: { name: 'Cotton romper', slug: 'cotton-romper' },
      variant: { sku: 'ROM-03', color: 'Sage', size: { code: '0-3M' } },
    },
    {
      quantity: 1,
      lineTotal: { amount: 9500, currency: 'RWF' },
      product: { name: 'Knit cardigan', slug: 'knit-cardigan' },
      variant: { sku: 'CAR-12', color: 'Cream', size: { code: '6-12M' } },
    },
  ],
  subtotal: { amount: 23500, currency: 'RWF' },
};

describe('ordering on WhatsApp', () => {
  it('lists every item with size, colour, quantity, price and reference, then the subtotal', () => {
    const text = whatsAppOrderMessage(bag);
    expect(text).toContain('1. Cotton romper');
    expect(text).toContain('Size 0-3M, Sage, quantity 2');
    expect(text).toContain('(ref ROM-03)');
    expect(text).toContain('2. Knit cardigan');
    expect(text).toMatch(/Subtotal: .*23,500/);
    expect(text).not.toContain('/products/');
  });

  it('links each product when the site address is known', () => {
    const text = whatsAppOrderMessage(bag, 'https://bambino.rw/');
    expect(text).toContain('https://bambino.rw/products/cotton-romper');
    expect(text).not.toContain('rw//products');
  });

  it('opens a chat with the shop number with the message filled in', () => {
    const href = whatsAppOrderHref('Hello & thanks');
    expect(href).toBe('https://wa.me/250722165783?text=Hello%20%26%20thanks');
  });
});
