import { resolve } from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  // Served under /admin as its own deployment, so staff code never ships in the customer bundle.
  basePath: '/admin',
  transpilePackages: [
    '@bambino/ui',
    '@bambino/api-client',
    '@bambino/config',
    '@bambino/utils',
    '@bambino/types',
  ],
  poweredByHeader: false,
  // A self-contained server for the container image (Dockerfile); traced from the monorepo root.
  output: 'standalone',
  outputFileTracingRoot: resolve(process.cwd(), '../..'),
  reactStrictMode: true,
  // The worker's bare address (/) has no page because of the basePath; send people to the dashboard.
  async redirects() {
    return [{ source: '/', destination: '/admin', basePath: false, permanent: false }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default config;
