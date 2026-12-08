import { defineConfig, fontProviders } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: process.env.FN_PUBLIC_URL || 'http://localhost:8100',
  base: '/astro',
  trailingSlash: 'always',
  // Every page is an HTML file at build time, except the two that answer a search: /search/ (with its query's results)
  // and /api/search, rendered on demand by the Node adapter's server (bin/serve.sh, port 3103). Caddy serves the files.
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  // External CSS and deferred JS (Arjen, 2026-12-06: "css external css file and js deferred"; "max stylesheet file is
  // 15kB per file", "smaller stylesheets can be combined"): Base.astro links shared/css/site.css (+ shop.css on
  // shop pages) right after the font preloads, nothing is inlined. The shared script is one external file: Astro
  // emits <script type="module" src>, deferred by nature.
  build: { format: 'directory', inlineStylesheets: 'never' },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-inter',
      // The metric-matched fallback faces are in shared/css/site.css (the same for all three builds): Astro's own
      // (Arial regular for every weight, Times New Roman 500 for a 600 heading) let the browser fake the bold, which
      // made the fallback 7-9% wider and shifted the home hero when the font came in late.
      fallbacks: ['Inter Fallback', 'system-ui', 'sans-serif'],
      optimizedFallbacks: false,
      options: {
        // Body: Inter, the variable font cut to weights 400-700 (all the CSS uses) and latin: 27 kB instead of 48 kB
        variants: [{ src: ['./src/fonts/inter-latin-400-700.woff2'], weight: '400 700', style: 'normal', display: 'swap' }],
      },
    },
    {
      // Headings: Fraunces 600, a static instance (opsz 72, SOFT 0, WONK 0) of the variable font, latin subset, 18 kB
      provider: fontProviders.local(),
      name: 'Fraunces',
      cssVariable: '--font-fraunces',
      fallbacks: ['Fraunces Fallback', 'Georgia', 'serif'],
      optimizedFallbacks: false,
      options: {
        variants: [{ src: ['./src/fonts/fraunces-latin-600.woff2'], weight: '600', style: 'normal', display: 'swap' }],
      },
    },
  ],
});
