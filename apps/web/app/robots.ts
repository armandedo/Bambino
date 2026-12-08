import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/site-url';

/** Private areas are never crawled. Until launch (SITE_INDEXING=true) nothing is. */
export default function robots(): MetadataRoute.Robots {
  const launched = process.env.SITE_INDEXING === 'true';
  return {
    rules: launched
      ? { userAgent: '*', allow: '/', disallow: ['/dashboard', '/account', '/checkout', '/cart', '/preview'] }
      : { userAgent: '*', disallow: '/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
