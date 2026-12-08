import type { Metadata } from 'next';
import NextLink from 'next/link';
import { INFO_LINK, InfoPage } from '@/components/info-page';
import { SupportContact } from '@/components/support-contact';

export const metadata: Metadata = {
  title: 'Help',
  description:
    'Answers about choosing a size, ordering, delivery in Kigali, paying by mobile money and your orders.',
  alternates: { canonical: '/help' },
};

const MOCK_PAYMENTS = process.env.NEXT_PUBLIC_MOCK_PAYMENTS === 'true';

export default function HelpPage() {
  return (
    <InfoPage
      title="Help"
      intro="Short answers about sizes, buying, delivery and your orders."
      sections={[
        {
          heading: 'Which size should I choose?',
          body: (
            <>
              <p>
                Start with your child’s age, then check the sizes offered on the product. Ages are a guide:
                fit varies by brand and style.
              </p>
              <p>
                <NextLink href="/fit" className={INFO_LINK}>
                  Find their size
                </NextLink>
              </p>
            </>
          ),
        },
        {
          heading: 'Do I need an account to buy?',
          body: (
            <p>
              No. Fill your bag and press Order on WhatsApp: your order opens in a WhatsApp chat with us, with
              your items already written in. Send it and we take it from there.
            </p>
          ),
        },
        {
          heading: 'How does delivery work?',
          body: (
            <>
              <p>
                Tell us your delivery address in the WhatsApp chat. We confirm the delivery fee and when your
                order will arrive before you pay.
              </p>
              <p>
                <NextLink href="/delivery-returns" className={INFO_LINK}>
                  Delivery and returns
                </NextLink>
              </p>
            </>
          ),
        },
        {
          heading: 'How do I pay?',
          body: (
            <p>
              By Mobile Money. Once we have confirmed your items and the delivery fee in the WhatsApp chat, we
              send you the total and how to pay.{MOCK_PAYMENTS ? ' This preview is a test shop.' : ''}
            </p>
          ),
        },
        {
          heading: 'Where is my order?',
          body: <p>Ask us in the same WhatsApp chat you ordered in, and we will tell you where it is.</p>,
        },
        {
          heading: 'Where are my favourites kept?',
          body: (
            <p>
              Tap the heart on anything you like. Favourites are saved on the device you are using, so they do
              not follow you to another phone or computer.
            </p>
          ),
        },
      ]}
    >
      <SupportContact />
    </InfoPage>
  );
}
