'use client';

import { buttonClasses } from '@bambino/ui';
import { type OrderBag, whatsAppOrderHref, whatsAppOrderMessage } from '@/lib/whatsapp-order';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

/** Sends the bag to the shop as a WhatsApp message. The customer reviews it and presses send in WhatsApp. */
export function WhatsAppOrderButton({ bag, onClick }: { bag: OrderBag; onClick?: () => void }) {
  return (
    <a
      href={whatsAppOrderHref(whatsAppOrderMessage(bag, SITE_URL))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={buttonClasses({ fullWidth: true, size: 'lg', className: 'cta' })}
    >
      Order on WhatsApp
    </a>
  );
}

export const WHATSAPP_ORDER_NOTE =
  'Your order opens in WhatsApp with your items filled in. Send it, and we confirm stock, delivery and Mobile Money payment in the chat.';
