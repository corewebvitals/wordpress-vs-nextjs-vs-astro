// Writes the minified copies of the shared stylesheets that the builds serve: shared/css/min/site.css and shop.css.
// Each must stay at most 15 kB (Arjen, 2026-12-06: "max stylesheet file is 15kB per file"); this script fails if not.
// Astro minifies the sources itself; WordPress serves these copies; Next.js may import either.
//   node shared/css/minify.mjs        (uses the lightningcss that Astro/Vite already install; no extra dependency)
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const here = new URL('.', import.meta.url).pathname;
const { transform } = createRequire(new URL('../../astro/package.json', import.meta.url))('lightningcss');
mkdirSync(`${here}min`, { recursive: true });
let failed = false;
for (const name of ['site', 'shop']) {
  const code = transform({ filename: `${name}.css`, code: readFileSync(`${here}${name}.css`), minify: true }).code.toString();
  writeFileSync(`${here}min/${name}.css`, code);
  const size = Buffer.byteLength(code);
  console.log(`${name}.css  ${size} bytes  (${gzipSync(code, { level: 9 }).length} gzip)`);
  if (size > 15 * 1024) failed = true;
}
if (failed) { console.error('a stylesheet is over 15 kB'); process.exit(1); }
