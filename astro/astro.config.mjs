import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: process.env.FN_PUBLIC_URL || 'http://localhost:8100',
  base: '/astro',
  trailingSlash: 'always',
  output: 'static', // every page is an HTML file at build time
  build: { format: 'directory' },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-inter',
      fallbacks: ['sans-serif'], // Astro scales a local Arial to Inter's metrics: no shift on swap
      options: {
        variants: [{ src: ['./src/fonts/inter-latin-var.woff2'], weight: '100 900', style: 'normal', display: 'swap' }],
      },
    },
  ],
});
