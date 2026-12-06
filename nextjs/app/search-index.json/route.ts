// The static search index the search page fetches: every product and post, card-size images. Built at build time
// (force-static), the same shape as the Astro build's /search-index.json.
import { articles, cartImage, img, imageSrcSet, imageUrl, products, url } from '@/lib/content';

export const dynamic = 'force-static';
export const revalidate = 3600;

const card = (file: string, alt: string, widths: number[]) => {
  const { width, height } = img(file);
  return { src: imageUrl(file, widths[1]), srcset: imageSrcSet(file, widths), width, height, alt };
};

export function GET() {
  const data = {
    products: products.map((p) => ({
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
    posts: articles.map((a) => ({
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
  };
  return Response.json(data);
}
