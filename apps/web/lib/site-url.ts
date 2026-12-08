/**
 * The website's public address, from the one setting NEXT_PUBLIC_SITE_URL (inlined at build time). Canonical
 * links, the sitemap, robots.txt, structured data and shared product links are all built from it, so moving to
 * the real domain is one value and a rebuild.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** An absolute address on this website for a path such as /products/romper. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
