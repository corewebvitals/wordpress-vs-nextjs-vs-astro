// The shop's content, for server components only (client components get just the data they need as props).
import { getImageProps } from 'next/image';
import articlesJson from './articles.json';
import siteJson from './site.json';
import catalogJson from './catalog.json';
import pagesJson from './pages.json';
import creditsJson from './credits.json';
import imageSizes from './image-sizes.json';

export type Article = (typeof articlesJson)[number];
export type Product = (typeof catalogJson.products)[number];
export type Category = (typeof catalogJson.categories)[number];
export type Page = (typeof pagesJson)[number];
export const articles: Article[] = articlesJson;
export const site = siteJson;
export const catalog = catalogJson;
export const products: Product[] = catalogJson.products;
export const categories: Category[] = catalogJson.categories;
export const pages: Page[] = pagesJson;
export const credits = creditsJson;

export const base = '/nextjs/'; // next.config basePath + trailing slash
export const url = {
  home: base,
  shop: (page = 1) => (page > 1 ? `${base}shop/page/${page}/` : `${base}shop/`),
  category: (slug: string) => `${base}product-category/${slug}/`,
  product: (slug: string) => `${base}product/${slug}/`,
  cart: `${base}cart/`,
  checkout: `${base}checkout/`,
  journal: (page = 1) => (page > 1 ? `${base}journal/page/${page}/` : `${base}journal/`),
  journalCategory: (slug: string) => `${base}journal/category/${slug}/`,
  post: (slug: string) => `${base}journal/${slug}/`,
  page: (slug: string) => `${base}${slug}/`,
  search: `${base}search/`,
  credits: `${base}credits/`,
};

export const SHOP_PER_PAGE = 12;
export const JOURNAL_PER_PAGE = 9;
export const pageCount = (n: number, per: number) => Math.max(1, Math.ceil(n / per));

export const JOURNAL_CATEGORIES = Object.entries(site.categories).map(([name, description]) => ({
  slug: name.toLowerCase(),
  name,
  description,
  count: articles.filter((a) => a.category === name).length,
}));

// `sizes` per image slot, matching the CSS grid (wrap 1240 px, 20 px padding); the same strings as Astro.
// The home hero is art-directed: a 4:5 portrait crop below 720 px (capped at 2x: a 384 px box gives 400w at 1x, 768w at
// 2x, so a phone never takes the 1200 px original), the 3:2 landscape from 720 px up, where the box is the full width.
export const HERO_SIZES = '100vw';
export const HERO_PORTRAIT_MEDIA = '(max-width: 719px)';
export const HERO_LANDSCAPE_MEDIA = '(min-width: 720px)';
export const CARD_SIZES = '(min-width: 1240px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)';
export const CATEGORY_SIZES = '(min-width: 1240px) 387px, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)';
export const PRODUCT_SIZES = '(min-width: 1240px) 600px, (min-width: 900px) calc(50vw - 44px), calc(100vw - 40px)';
export const POST_CARD_SIZES = '(min-width: 1240px) 387px, (min-width: 1024px) 31vw, (min-width: 640px) calc(50vw - 30px), calc(100vw - 40px)';
export const POST_SIZES = '(min-width: 1240px) 860px, (min-width: 1024px) calc(100vw - 380px), calc(100vw - 40px)';

// An image file under content/images, with its real size (read by scripts/copy-shared.mjs).
export const img = (file: string) => {
  const size = (imageSizes as Record<string, number[]>)[file];
  if (!size) throw new Error(`Image not found: ${file}`);
  return { src: `${base}images/${file}`, width: size[0], height: size[1] };
};

// The URL of one optimised image at about `width` px (Next's own loader: the nearest configured width at or above).
export const imageUrl = (file: string, width: number) => {
  const { src } = img(file);
  return getImageProps({ src, width, height: width, alt: '' }).props.src;
};
// Exactly `width` px wide (it must be one of next.config's sizes): the search results' short srcset.
export const imageSrcSet = (file: string, widths: number[]) =>
  widths.map((w) => `${imageUrl(file, w).replace(/([?&]w=)\d+/, `$1${w}`)} ${w}w`).join(', ');

// The small square image the cart shows (the smallest configured size, 320 px): its URL travels with the product.
export const cartImage = (p: Product) => imageUrl(p.images[0].file, 160);

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug)!;
export const featured = products.filter((p) => p.featured);
export const inCategory = (slug: string) => products.filter((p) => p.category === slug);
export const relatedProducts = (p: Product) => inCategory(p.category).filter((x) => x.slug !== p.slug).slice(0, 4);
