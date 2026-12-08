import type { Cart } from '@bambino/api-client';
import { SUPPORT_CONTACT } from '@bambino/config';
import { formatMoney, isCurrencyCode } from '@bambino/utils';

/**
 * Orders are placed in a WhatsApp chat with the shop: the bag becomes a message the customer sends, and the shop
 * confirms stock, delivery and Mobile Money payment in the chat. Nothing is sent until the customer presses send.
 */

type Money = { amount: number; currency: string };
type OrderLine = Pick<Cart['items'][number], 'quantity' | 'lineTotal'> & {
  product: { name: string; slug: string };
  variant: { sku: string; color: string; size: { code: string } };
};
export interface OrderBag {
  items: OrderLine[];
  subtotal: Money;
}

function money(value: Money): string {
  const { amount, currency } = value;
  return isCurrencyCode(currency)
    ? formatMoney({ amount, currency }, 'en-RW')
    : `${value.currency} ${value.amount}`;
}

/** The message typed into the chat for the customer. `siteUrl` adds a link to each product, when known. */
export function whatsAppOrderMessage(bag: OrderBag, siteUrl?: string): string {
  const base = siteUrl?.replace(/\/+$/, '');
  const lines = bag.items.map((item, index) => {
    const detail = `Size ${item.variant.size.code}, ${item.variant.color}, quantity ${item.quantity}`;
    const link = base ? `\n   ${base}/products/${item.product.slug}` : '';
    return `${index + 1}. ${item.product.name}\n   ${detail}: ${money(item.lineTotal)} (ref ${item.variant.sku})${link}`;
  });
  return [
    'Hello Bambino, I would like to order:',
    '',
    ...lines,
    '',
    `Subtotal: ${money(bag.subtotal)}`,
    '',
    'Please confirm availability, delivery and payment.',
  ].join('\n');
}

/** Opens a chat with the shop's WhatsApp number with the message filled in. */
export function whatsAppOrderHref(message: string): string {
  return `${SUPPORT_CONTACT.whatsappHref}?text=${encodeURIComponent(message)}`;
}
