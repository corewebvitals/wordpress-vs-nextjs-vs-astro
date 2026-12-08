// The catalogue the Astro server searches (src/lib/search.ts): every product and post, card-size images, written with
// the static pages so its image URLs are the built files.
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { CARD_SIZES, POST_CARD_SIZES, articles, cartImage, imageOf, img, products, url } from '../lib/content';

const card = async (src: ImageMetadata, alt: string, widths: number[], sizes: string) => {
  const r = await getImage({ src, format: 'avif', widths, sizes });
  return { src: r.src, srcset: r.srcSet.attribute, width: src.width, height: src.height, alt };
};

export const GET: APIRoute = async () => {
  const data = {
    products: await Promise.all(
      products.map(async (p) => ({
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
        image: await card(img(p.images[0].file), p.images[0].alt, [320, 480, 640], CARD_SIZES),
        cartImage: await cartImage(p),
      })),
    ),
    posts: await Promise.all(
      articles.map(async (a) => ({
        slug: a.slug,
        title: a.title,
        url: url.post(a.slug),
        category: a.category,
        excerpt: a.excerpt,
        date: a.date,
        dateDisplay: a.dateDisplay,
        readingTime: a.readingTime,
        image: await card(imageOf(a), a.image.alt, [400, 640, 800], POST_CARD_SIZES),
      })),
    ),
  };
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
};
