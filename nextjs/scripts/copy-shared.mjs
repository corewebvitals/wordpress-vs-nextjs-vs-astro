// Copies the shared design and content into this app before a build, and notes every image's real size
// (next/image needs width and height; Astro reads them from the files itself).
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

// The shared stylesheets are served as they are, as static files (public/css/), and linked from the layout and the
// routes: imported through the bundler, Next would merge and re-split them. ?v= is the content hash (cache busting).
rmSync('public/css', { recursive: true, force: true });
mkdirSync('public/css', { recursive: true });
// shared/css/min/: the minified copies (shared/css/minify.mjs), each at most 15 kB
for (const f of readdirSync('../shared/css/min').filter((f) => f.endsWith('.css'))) cpSync(`../shared/css/min/${f}`, `public/css/${f}`);
const css = {};
for (const f of readdirSync('public/css')) css[f] = createHash('sha256').update(readFileSync(`public/css/${f}`)).digest('hex').slice(0, 10);
// The icon map (one SVG sprite, <use href="…#name">), served the same way: public/icons.svg?v=<content hash>
cpSync('../shared/icons.svg', 'public/icons.svg');
css['icons.svg'] = createHash('sha256').update(readFileSync('public/icons.svg')).digest('hex').slice(0, 10);
// The two font files, served the same way: public/fonts/<file>?v=<content hash> (the layout prints their @font-face
// rules and preloads; next/font is not used)
rmSync('public/fonts', { recursive: true, force: true });
mkdirSync('public/fonts', { recursive: true });
for (const f of readdirSync('../shared/fonts').filter((f) => f.endsWith('.woff2'))) {
  cpSync(`../shared/fonts/${f}`, `public/fonts/${f}`);
  css[f] = createHash('sha256').update(readFileSync(`public/fonts/${f}`)).digest('hex').slice(0, 10);
}
writeFileSync('lib/css.json', JSON.stringify(css));
rmSync('app/site.css', { force: true });
for (const f of ['articles', 'site', 'catalog', 'pages', 'credits']) cpSync(`../content/${f}.json`, `lib/${f}.json`);
rmSync('public/images', { recursive: true, force: true });
cpSync('../content/images', 'public/images', { recursive: true });

const sizes = {};
for (const file of readdirSync('public/images', { recursive: true })) {
  if (!String(file).endsWith('.jpg')) continue;
  const { width, height } = await sharp(`public/images/${file}`).metadata();
  sizes[String(file).split('\\').join('/')] = [width, height];
}
writeFileSync('lib/image-sizes.json', JSON.stringify(sizes));
