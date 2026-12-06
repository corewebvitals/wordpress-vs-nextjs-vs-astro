import type { NextConfig } from 'next';

const config: NextConfig = {
  basePath: '/nextjs',
  trailingSlash: true,
  // The search API answers at /nextjs/api/search, without the slash (the URL all three builds share, and the one the
  // search page's preload names): Next's own trailing-slash redirect would answer it with a 308. proxy.ts redirects
  // every other path as that redirect did.
  skipTrailingSlashRedirect: true,
  // proxy.ts preloads the search page's query string as the browser sent it; Next's normalised URL re-encodes it (a
  // space sent as %20 comes back as +), and a preload under another URL goes unused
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
      { source: '/icons.svg', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};

export default config;
