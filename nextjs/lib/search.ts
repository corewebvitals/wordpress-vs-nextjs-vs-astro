// The search behind /api/search: the catalogue and the journal, ranked on the server for every query (Arjen,
// 2026-12-06: one server query per search, no index in the browser). The items have the shape the old static
// search-index.json had, so the page renders them as before. Server only: the catalogue stays out of the browser.
import { articles, cartImage, img, imageSrcSet, imageUrl, products, url } from './content';

const card = (file: string, alt: string, widths: number[]) => {
  const { width, height } = img(file);
  return { src: imageUrl(file, widths[1]), srcset: imageSrcSet(file, widths), width, height, alt };
};

const norm = (s: unknown) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Built once per server process: the items and their normalised text (all fields, and the name or title on its own)
const index = <T,>(list: T[], fields: (keyof T)[]) =>
  list.map((item, order) => ({
    item,
    order,
    text: fields.map((f) => norm(item[f])).join(' '),
    name: norm(item[fields[0]]),
  }));

const productIndex = index(
  products.map((p) => ({
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    name: p.name,
    url: url.product(p.slug),
    category: p.categoryName,
    short: p.short,
    price: p.price,
    regularPrice: p.regularPrice,
    priceDisplay: p.priceDisplay,
    regularPriceDisplay: p.regularPriceDisplay,
    inStock: p.inStock,
    hasSizes: Boolean(p.sizes),
    image: card(p.images[0].file, p.images[0].alt, [320, 480, 640]),
    cartImage: cartImage(p),
  })),
  ['name', 'category', 'short', 'sku'],
);
const postIndex = index(
  articles.map((a) => ({
    slug: a.slug,
    title: a.title,
    url: url.post(a.slug),
    category: a.category,
    excerpt: a.excerpt,
    date: a.date,
    dateDisplay: a.dateDisplay,
    readingTime: a.readingTime,
    image: card(a.image.file, a.image.alt, [400, 640, 768]),
  })),
  ['title', 'excerpt', 'category'],
);

// Every term must match; items whose name (or title) holds more of the terms first; then the catalogue order
const rank = <T,>(list: { item: T; order: number; text: string; name: string }[], terms: string[]) =>
  list
    .filter((r) => terms.every((t) => r.text.includes(t)))
    .map((r) => ({ ...r, score: terms.filter((t) => r.name.includes(t)).length }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((r) => r.item);

export function search(q: string) {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return { products: [], posts: [] };
  return { products: rank(productIndex, terms), posts: rank(postIndex, terms) };
}
