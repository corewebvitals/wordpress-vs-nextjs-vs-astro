// Builds content/articles.json from the Markdown articles, once, so that all
// three builds render exactly the same article HTML.
//   npm run content
import { readFileSync, writeFileSync, readdirSync, copyFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';

const dir = dirname(fileURLToPath(import.meta.url));
const photos = JSON.parse(readFileSync(join(dir, 'images.json'), 'utf8'));
mkdirSync(join(dir, 'images'), { recursive: true });

const dateDisplay = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

const articles = readdirSync(join(dir, 'articles'))
  .filter((f) => f.endsWith('.md'))
  .map((file) => {
    const { data, content } = matter(readFileSync(join(dir, 'articles', file), 'utf8'));
    const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date);
    const photo = photos[data.slug];
    if (!photo) throw new Error(`No photo for ${data.slug} in images.json`);
    const credit = JSON.parse(readFileSync(join(dir, 'originals', `${photo.id}.json`), 'utf8'));
    copyFileSync(join(dir, 'originals', `${photo.id}.jpg`), join(dir, 'images', `${data.slug}.jpg`));
    return {
      slug: data.slug,
      title: data.title,
      category: data.category,
      categorySlug: data.category.toLowerCase(),
      date,
      dateDisplay: dateDisplay(date),
      author: data.author,
      excerpt: data.excerpt,
      readingTime: data.readingTime,
      html: marked.parse(content.trim()).trim(),
      image: {
        file: `${data.slug}.jpg`,
        width: 2400,
        height: 1600,
        alt: photo.alt,
        credit: { author: credit.author, url: credit.url },
      },
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

writeFileSync(join(dir, 'articles.json'), JSON.stringify(articles, null, 2) + '\n');
console.log(`${articles.length} articles -> content/articles.json`);
