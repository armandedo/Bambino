import { resolve } from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { assertLaunchReady } from './lib/launch-env';
import { staticSecurityHeaders } from './lib/security-headers';

const config: NextConfig = {
  // Internal packages ship TypeScript source; Next compiles them.
  transpilePackages: [
    '@bambino/validation',
    '@bambino/config',
    '@bambino/ui',
    '@bambino/api-client',
    '@bambino/utils',
    '@bambino/types',
  ],
  poweredByHeader: false,
  images: {
    formats: ['image/webp'],
    // Product photos are large originals that rarely change: keep each resized copy for a day, not four hours.
    minimumCacheTTL: 86_400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-5b4610946f0245dfac06c02558e326a2.r2.dev',
        pathname: '/products/**',
      },
      ...(process.env.STORAGE_PUBLIC_BASE_URL
        ? [new URL(`${process.env.STORAGE_PUBLIC_BASE_URL.replace(/\/$/, '')}/**`)]
        : []),
    ],
  },
  // A self-contained server for the container image (Dockerfile); traced from the monorepo root.
  output: 'standalone',
  outputFileTracingRoot: resolve(process.cwd(), '../..'),
  // The Content-Security-Policy carries a per-request nonce, so proxy.ts sets it.
  async headers() {
    return [{ source: '/:path*', headers: staticSecurityHeaders(process.env.NODE_ENV === 'production') }];
  },
  // Earlier addresses keep working (emails, bookmarks, shared links) after each move, with a 301 so search engines
  // move their ranking to the new address. /shop with its ?age= and ?category= is redirected in proxy.ts, because
  // its new path depends on the query.
  async redirects() {
    const moved = [
      { source: '/subscriptions', destination: '/' },
      { source: '/plans', destination: '/' },
      { source: '/dashboard/subscription/:path*', destination: '/' },
      { source: '/dashboard/wardrobe', destination: '/dashboard/orders' },
      { source: '/dashboard/exchange', destination: '/delivery-returns' },
      { source: '/exchange', destination: '/delivery-returns' },
      { source: '/how-it-works', destination: '/delivery-returns' },
      { source: '/about', destination: '/' },
      { source: '/sustainability', destination: '/' },
      { source: '/size-finder', destination: '/fit' },
      { source: '/account/settings', destination: '/account' },
      { source: '/account/baby', destination: '/dashboard/baby' },
      { source: '/account/exchanges', destination: '/delivery-returns' },
      { source: '/account/orders/:path*', destination: '/dashboard/orders/:path*' },
      { source: '/account/subscription/:path*', destination: '/' },
      { source: '/product/:slug', destination: '/products/:slug' },
      { source: '/shop/:slug', destination: '/products/:slug' },
    ];
    return moved.map((redirect) => ({ ...redirect, statusCode: 301 as const }));
  },
  reactStrictMode: true,
};

/** Production builds must be launch-ready, or marked as a preview (lib/launch-env.ts). */
export default function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    const problems = assertLaunchReady(process.env);
    // Build workers load this file again and inherit the environment: warn once.
    if (problems.length > 0 && !process.env.BAMBINO_PREVIEW_WARNED) {
      process.env.BAMBINO_PREVIEW_WARNED = '1';
      for (const problem of problems) console.warn(`Preview build: ${problem}`);
    }
  }
  return config;
}
