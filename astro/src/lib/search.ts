// The search of the Astro build, on its server (the Node adapter; every other page is a static file). It reads the
// catalogue the build wrote (search-index.json: every product and post, card-size images, built with the static
// pages so the image URLs are the same files) and ranks it per query, with an artificial delay "that most resembles a
// real query" (Arjen, 2026-12-06): SEARCH_DELAY_MS, the measured server time of the WordPress database query for the
// same search. The same rules as the other builds: lowercase, accents off, every word somewhere in the fields; more
// words in the name first, then catalogue order. Server only.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Img = { src: string; srcset: string; width: number; height: number; alt: string };
export type SearchProduct = {
  id: number; sku: string; name: string; url: string; category: string; short: string; price: number;
  regularPrice: number | null; priceDisplay: string; regularPriceDisplay: string | null; inStock: boolean;
  hasSizes: boolean; image: Img; cartImage: string;
};
export type SearchPost = { title: string; url: string; category: string; excerpt: string; dateDisplay: string; date: string; readingTime: number; image: Img };
export type Results = { products: SearchProduct[]; posts: SearchPost[] };

// The server runs from astro/ (bin/serve.sh); FN_SEARCH_INDEX overrides
const INDEX = process.env.FN_SEARCH_INDEX || join(process.cwd(), 'dist/client/search-index.json');
let data: Results | undefined;
const load = () => (data ??= JSON.parse(readFileSync(INDEX, 'utf8')) as Results);

const DELAY = Number(process.env.SEARCH_DELAY_MS ?? 31); // 31 ms + ranking = the 34 ms of the WordPress route for "boot" (median, 2026-12-06)
const norm = (s: unknown) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const rank = <T extends Record<string, unknown>>(list: T[], fields: (keyof T)[], terms: string[]) =>
  list
    .map((item, order) => {
      const text = fields.map((f) => norm(item[f])).join(' ');
      if (!terms.every((t) => text.includes(t))) return null;
      const name = norm(item[fields[0]]);
      return { item, order, score: terms.filter((t) => name.includes(t)).length };
    })
    .filter((r): r is { item: T; order: number; score: number } => r !== null)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((r) => r.item);

export async function search(q: string): Promise<Results> {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const { products, posts } = load();
  const found = terms.length
    ? { products: rank(products, ['name', 'category', 'short', 'sku'], terms), posts: rank(posts, ['title', 'excerpt', 'category'], terms) }
    : { products: [], posts: [] };
  await new Promise((resolve) => setTimeout(resolve, DELAY));
  return found;
}
