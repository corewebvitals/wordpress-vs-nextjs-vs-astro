// Copies the shared design and content into this app before a build.
import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('app/fonts', { recursive: true });
cpSync('../shared/site.css', 'app/site.css');
cpSync('../shared/fonts/inter-latin-var.woff2', 'app/fonts/inter-latin-var.woff2');
cpSync('../content/articles.json', 'lib/articles.json');
cpSync('../content/site.json', 'lib/site.json');
cpSync('../content/images', 'public/images', { recursive: true });
