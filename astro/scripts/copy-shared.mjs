// Copies the shared design and content into this project before a build.
import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('src/fonts', { recursive: true });
cpSync('../shared/site.css', 'src/styles/site.css');
cpSync('../shared/site.js', 'src/scripts/site.js');
cpSync('../shared/fonts/inter-latin-var.woff2', 'src/fonts/inter-latin-var.woff2');
cpSync('../content/articles.json', 'src/lib/articles.json');
cpSync('../content/site.json', 'src/lib/site.json');
cpSync('../content/images', 'src/images', { recursive: true });
