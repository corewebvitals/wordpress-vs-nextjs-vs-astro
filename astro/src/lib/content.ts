import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import articlesJson from './articles.json';
import siteJson from './site.json';
import catalogJson from './catalog.json';
import pagesJson from './pages.json';
import creditsJson from './credits.json';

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

export const base = import.meta.env.BASE_URL; // "/astro/"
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

// `sizes` per image slot, matching the CSS grid (wrap 1240 px, 20 px padding)
export const HERO_SIZES = '100vw';
export const CARD_SIZES = '(min-width: 1240px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)';
export const CATEGORY_SIZES = '(min-width: 1240px) 387px, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)';
export const PRODUCT_SIZES = '(min-width: 1240px) 600px, (min-width: 900px) calc(50vw - 44px), calc(100vw - 40px)';
export const POST_CARD_SIZES = '(min-width: 1240px) 387px, (min-width: 1024px) 31vw, (min-width: 640px) calc(50vw - 30px), calc(100vw - 40px)';
export const POST_SIZES = '(min-width: 1240px) 860px, (min-width: 1024px) calc(100vw - 380px), calc(100vw - 40px)';
// The same steps as next.config imageSizes + deviceSizes, so all three builds offer the same choices.
// (Astro drops the steps above an image's own width and adds that width: products top out at their 800-1200 px.)
export const WIDTHS = [320, 400, 480, 640, 768, 1024, 1280, 1536, 2048];
export const THUMB_WIDTHS = [160, 320];

const images = import.meta.glob<{ default: ImageMetadata }>('../images/**/*.jpg', { eager: true });
export const img = (file: string) => {
  const found = images[`../images/${file}`];
  if (!found) throw new Error(`Image not found: ${file}`);
  return found.default;
};
export const imageOf = (a: Article) => img(a.image.file);

// The small square image the cart shows (one AVIF, 200 px): its URL travels with the product into the cart.
const cartImages = new Map<string, Promise<string>>();
export function cartImage(p: Product) {
  const file = p.images[0].file;
  if (!cartImages.has(file)) {
    cartImages.set(file, getImage({ src: img(file), width: 200, height: 200, format: 'avif' }).then((r) => r.src));
  }
  return cartImages.get(file)!;
}

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug)!;
export const featured = products.filter((p) => p.featured);
export const inCategory = (slug: string) => products.filter((p) => p.category === slug);
export const relatedProducts = (p: Product) => inCategory(p.category).filter((x) => x.slug !== p.slug).slice(0, 4);
export const recentPosts = (n = 4) => articles.slice(0, n);
