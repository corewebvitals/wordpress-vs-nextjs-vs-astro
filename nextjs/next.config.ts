import type { NextConfig } from 'next';

const config: NextConfig = {
  basePath: '/nextjs',
  trailingSlash: true,
  // The search API answers at /nextjs/api/search, without the slash (the URL all three builds share): Next's own
  // trailing-slash redirect would answer it with a 308. proxy.ts redirects every other path as that redirect did.
  skipTrailingSlashRedirect: true,
  // proxy.ts reads the URL as the browser sent it (its trailing-slash redirect keeps the query string as sent: Next's
  // normalised URL re-encodes it, a space sent as %20 comes back as +)
  skipProxyUrlNormalize: true,
  compress: false, // Caddy compresses all three builds the same way
  poweredByHeader: false,
  turbopack: { root: __dirname },
  // The CSS Next bundles itself (next/font's @font-face rules and app/next.css, under 1 kB) goes inline in the <head>,
  // as the other two builds inline their @font-face rules; as a file it is a third render-blocking request that can
  // land behind the hero and the scripts on a slow line. site.css and shop.css stay files, as in the other builds.
  experimental: { inlineCss: true },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 768, 1024, 1280, 1536, 2048],
    imageSizes: [320, 400, 480],
    minimumCacheTTL: 31536000,
  },
  async headers() {
    return [
      // versioned by ?v=<content hash>: cache for a year, like the hashed files of the other two builds
      { source: '/css/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/icons.svg', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};

export default config;
