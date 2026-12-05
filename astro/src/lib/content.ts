import type { ImageMetadata } from 'astro';
import articlesJson from './articles.json';
import siteJson from './site.json';

export type Article = (typeof articlesJson)[number];
export const articles: Article[] = articlesJson;
export const site = siteJson;

export const CATEGORIES = [
  ['skills', 'Skills'],
  ['gear', 'Gear'],
  ['planning', 'Planning'],
  ['weather', 'Weather'],
] as const;

export const FEATURE_SIZES = '(min-width: 1240px) 714px, (min-width: 900px) 58vw, calc(100vw - 40px)';
export const CARD_SIZES = '(min-width: 1240px) 371px, (min-width: 704px) calc(50vw - 32px), calc(100vw - 40px)';
export const POST_SIZES = '(min-width: 800px) 720px, calc(100vw - 40px)';
// The same steps as next.config imageSizes + deviceSizes, so all three builds offer the same choices.
export const WIDTHS = [320, 400, 480, 640, 768, 1024, 1280, 1536, 2048];

const images = import.meta.glob<{ default: ImageMetadata }>('../images/*.jpg', { eager: true });
export const imageOf = (a: Article) => images[`../images/${a.image.file}`].default;

export function related(article: Article): Article[] {
  const same = articles.filter((a) => a.slug !== article.slug && a.category === article.category).slice(0, 3);
  const rest = articles.filter((a) => a.slug !== article.slug && !same.includes(a));
  return [...same, ...rest].slice(0, 3);
}
