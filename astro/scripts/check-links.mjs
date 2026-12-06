// Checks every internal link and asset in dist/: href, src, srcset, imagesrcset, action and the search index's URLs.
//   node scripts/check-links.mjs        (after npm run build)
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = new URL('../dist/', import.meta.url).pathname;
const BASE = '/astro/';
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))));
walk(dist);
const exists = (path) => {
  if (!path.startsWith(BASE)) return null; // another build (/wordpress/, /nextjs/) or external: not ours to check
  const rel = decodeURIComponent(path.slice(BASE.length));
  const file = join(dist, rel);
  return existsSync(rel.endsWith('/') || rel === '' ? join(file, 'index.html') : file);
};
const bad = new Map();
let checked = 0;
const check = (from, raw) => {
  const path = raw.replace(/&amp;/g, '&').split('#')[0].split('?')[0];
  if (!path || /^(https?:|mailto:|tel:|data:)/.test(path)) return;
  const ok = exists(path);
  if (ok === null) return;
  checked++;
  if (!ok) bad.set(`${path}  (in ${from.slice(dist.length)})`, true);
};
for (const file of files) {
  if (file.endsWith('.html')) {
    const html = readFileSync(file, 'utf8');
    for (const [, , url] of html.matchAll(/\s(href|src|action)="([^"]*)"/g)) check(file, url);
    for (const [, , set] of html.matchAll(/\s(srcset|imagesrcset)="([^"]*)"/g))
      for (const part of set.split(',')) check(file, part.trim().split(/\s+/)[0]);
    for (const [, url] of html.matchAll(/url\("?([^")]+)"?\)/g)) check(file, url);
  } else if (file.endsWith('search-index.json')) {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    for (const item of [...data.products, ...data.posts]) {
      check(file, item.url);
      check(file, item.image.src);
      for (const part of item.image.srcset.split(',')) check(file, part.trim().split(/\s+/)[0]);
      if (item.cartImage) check(file, item.cartImage);
    }
  }
}
// data-url / data-image on add-to-cart buttons travel into the cart
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  for (const [, , url] of html.matchAll(/\sdata-(url|image|index|shop-url|checkout-url)="([^"]*)"/g)) check(file, url);
}
console.log(`${files.length} files, ${checked} internal links checked, ${bad.size} broken`);
for (const b of [...bad.keys()].slice(0, 50)) console.log('  broken:', b);
process.exit(bad.size ? 1 : 0);
