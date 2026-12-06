// Copies the shared design and content into this project before a build.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
mkdirSync('src/fonts', { recursive: true });
rmSync('src/styles', { recursive: true, force: true });
mkdirSync('src/styles/css', { recursive: true });
for (const f of ['site.css', 'shop.css']) cpSync(`../shared/css/${f}`, `src/styles/css/${f}`); // linked by Base.astro
cpSync('../shared/site.js', 'src/scripts/site.js');
cpSync('../shared/icons.svg', 'src/styles/icons.svg'); // the icon map, linked by Icon.astro and Base.astro
for (const f of ['inter-latin-400-700.woff2', 'fraunces-latin-600.woff2']) cpSync(`../shared/fonts/${f}`, `src/fonts/${f}`);
for (const f of ['articles', 'site', 'catalog', 'pages', 'credits']) cpSync(`../content/${f}.json`, `src/lib/${f}.json`);
rmSync('src/images', { recursive: true, force: true });
cpSync('../content/images', 'src/images', { recursive: true });
