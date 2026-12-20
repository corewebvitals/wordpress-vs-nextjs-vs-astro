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
      { source: '/fonts/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/icons.svg', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};

export default config;
