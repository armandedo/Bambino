import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { loadShopIndex } from '@/lib/shop-index-server';
import { siteDefaults } from '@/lib/shop-seo';
import { SITE_URL } from '@/lib/site-url';
import './globals.css';

// Self-hosted (Space Grotesk, SIL Open Font License 1.1): the build never downloads a font, and the visitor's
// browser never contacts Google. A variable font file covering weights 300 to 700, Latin subset.
const spaceGrotesk = localFont({
  src: './fonts/SpaceGrotesk-latin.woff2',
  weight: '300 700',
  style: 'normal',
  variable: '--font-grotesk',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const defaults = siteDefaults(await loadShopIndex());
  return {
    // Relative canonical and social-card addresses resolve against the site's public address.
    metadataBase: new URL(SITE_URL),
    title: { default: defaults.title, template: '%s | Bambino' },
    description: defaults.description,
    // One switch with robots.txt: nothing is indexed until SITE_INDEXING=true (set it with the real domain).
    robots:
      process.env.SITE_INDEXING === 'true' ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Render every page per request: the CSP nonce set by proxy.ts must be in the HTML, and a page built ahead of
  // time has none. API data is still cached by each fetch's own `revalidate`.
  await connection();
  return (
    <html lang="en" className={spaceGrotesk.variable}>
      <body>{children}</body>
    </html>
  );
}
