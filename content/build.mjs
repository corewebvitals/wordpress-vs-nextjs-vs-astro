// Builds the data all three builds render from, once, so that they print exactly the same text and prices:
//   content/articles.json   the journal (Markdown in content/articles/)
//   content/catalog.json    the shop: 6 categories, 36 products (content/categories.json, content/products/*.md)
//   content/pages.json      contact, about, shipping & returns, privacy (content/pages/*.md)
//   content/credits.json    every photo, its author and its license (for the /credits/ page)
// and copies the photos the builds use into content/images/ (articles at the top, products/ and categories/).
//   npm run content
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, readdirSync, copyFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';

const dir = dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(join(dir, ...p), 'utf8');
const json = (...p) => JSON.parse(read(...p));
const site = json('site.json');
const photos = json('images.json'); // journal photos (Picsum)
const productAlts = json('product-images.json'); // product photos (Openverse): key -> alt text
for (const d of ['images', 'images/products', 'images/categories']) mkdirSync(join(dir, d), { recursive: true });

// One price format for all three builds: "€129.00" (integer cents in, no thousands separator: nothing costs €1,000)
const formatPrice = (cents) => `€${(cents / 100).toFixed(2)}`;
const dateDisplay = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const LICENSES = {
  by: (v) => `CC BY ${v}`,
  'by-sa': (v) => `CC BY-SA ${v}`,
  cc0: () => 'CC0 1.0',
  pdm: () => 'Public Domain Mark',
};
const UNSPLASH = { license: 'Unsplash License', licenseUrl: 'https://unsplash.com/license' };
const credits = [];
const picsum = (id) => {
  const c = json('originals', `${id}.json`);
  return { author: c.author, url: c.url };
};

// Journal
const articles = readdirSync(join(dir, 'articles'))
  .filter((f) => f.endsWith('.md'))
  .map((file) => {
    const { data, content } = matter(read('articles', file));
    const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date);
    const photo = photos[data.slug];
    if (!photo) throw new Error(`No photo for ${data.slug} in images.json`);
    copyFileSync(join(dir, 'originals', `${photo.id}.jpg`), join(dir, 'images', `${data.slug}.jpg`));
    const credit = picsum(photo.id);
    credits.push({ file: `${data.slug}.jpg`, usedFor: `Journal: ${data.title}`, author: credit.author, url: credit.url, ...UNSPLASH });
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
      relatedProducts: data.relatedProducts ?? [],
      html: marked.parse(content.trim()).trim(),
      image: { file: `${data.slug}.jpg`, width: 2400, height: 1600, alt: photo.alt, credit },
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

// Shop
const categoryList = json('categories.json');
const sizeSets = {
  eu: { label: 'Size (EU)', values: ['38', '39', '40', '41', '42', '43', '44', '45', '46'] },
  apparel: { label: 'Size', values: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
};
const products = readdirSync(join(dir, 'products'))
  .filter((f) => f.endsWith('.md'))
  .map((file) => {
    const { data, content } = matter(read('products', file));
    const category = categoryList.find((c) => c.slug === data.category);
    if (!category) throw new Error(`${file}: unknown category ${data.category}`);
    if (!data.images?.length) throw new Error(`${file}: no images`);
    const sizes = data.sizes ? sizeSets[data.sizes] : null;
    if (data.sizes && !sizes) throw new Error(`${file}: unknown size set ${data.sizes}`);
    const images = data.images.map((key) => {
      const c = json('originals', `${key}.json`);
      if (!productAlts[key]) throw new Error(`${file}: no alt text for ${key} in product-images.json`);
      copyFileSync(join(dir, 'originals', `${key}.jpg`), join(dir, 'images', 'products', `${key}.jpg`));
      return {
        file: `products/${key}.jpg`,
        width: c.width,
        height: c.height,
        alt: productAlts[key],
        credit: {
          author: c.author || 'Unknown',
          authorUrl: c.author_url || null,
          url: c.url,
          license: LICENSES[c.license]?.(c.license_version) ?? c.license,
          licenseUrl: c.license_url,
          source: c.source,
        },
      };
    });
    return {
      id: data.id,
      slug: data.slug,
      sku: data.sku,
      name: data.name,
      category: category.slug,
      categoryName: category.name,
      price: data.price,
      regularPrice: data.regularPrice ?? null,
      onSale: Boolean(data.regularPrice),
      priceDisplay: formatPrice(data.price),
      regularPriceDisplay: data.regularPrice ? formatPrice(data.regularPrice) : null,
      short: data.short,
      html: marked.parse(content.trim()).trim(),
      specs: data.specs,
      sizes: sizes ? sizes.values : null,
      sizeLabel: sizes ? sizes.label : null,
      stock: data.stock,
      inStock: data.stock === 'instock',
      featured: Boolean(data.featured),
      images,
    };
  })
  .sort((a, b) => a.id - b.id);

for (const p of products) {
  for (const img of p.images) {
    const seen = credits.find((c) => c.file === img.file);
    if (seen) seen.usedFor += `, ${p.name}`;
    else credits.push({ file: img.file, usedFor: p.name, ...img.credit });
  }
}
const slugs = new Set(products.map((p) => p.slug));
for (const a of articles) for (const s of a.relatedProducts) if (!slugs.has(s)) throw new Error(`${a.slug}: unknown product ${s}`);
for (const c of categoryList) {
  const seen = new Set();
  for (const p of products.filter((x) => x.category === c.slug))
    for (const img of p.images) {
      if (seen.has(img.file)) throw new Error(`${c.slug}: ${img.file} used twice in one category`);
      seen.add(img.file);
    }
}

const categories = categoryList.map((c) => {
  copyFileSync(join(dir, 'originals', `${c.image.id}.jpg`), join(dir, 'images', 'categories', `${c.slug}.jpg`));
  const credit = picsum(c.image.id);
  credits.push({ file: `categories/${c.slug}.jpg`, usedFor: `Category: ${c.name}`, author: credit.author, url: credit.url, ...UNSPLASH });
  return {
    slug: c.slug,
    name: c.name,
    description: c.description,
    count: products.filter((p) => p.category === c.slug).length,
    image: { file: `categories/${c.slug}.jpg`, width: 1800, height: 1200, alt: c.image.alt, credit },
  };
});

// The home hero
copyFileSync(join(dir, 'originals', `${site.hero.image.id}.jpg`), join(dir, 'images', 'home-hero.jpg'));
const heroCredit = picsum(site.hero.image.id);
credits.unshift({ file: 'home-hero.jpg', usedFor: 'Home page', author: heroCredit.author, url: heroCredit.url, ...UNSPLASH });
// Phones get a 4:5 crop of the same photo: the hero box there is 390 x 480 px, so the 3:2 photo would need 720 CSS px
// of width (2048 px on a 3x screen, 428 kB) to cover it, of which half is cut off (home LCP 3.2-3.4 s, 2026-12-06).
{
  const sharp = createRequire(new URL('../astro/package.json', import.meta.url))('sharp');
  await sharp(join(dir, 'originals', `${site.hero.image.id}.jpg`))
    .resize(1200, 1500, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(join(dir, 'images', 'home-hero-portrait.jpg'));
}

const catalog = {
  currency: 'EUR',
  shipping: { ...site.shipping, freeFromDisplay: formatPrice(site.shipping.freeFrom), costDisplay: formatPrice(site.shipping.cost) },
  hero: {
    image: { file: 'home-hero.jpg', width: 2400, height: 1600, alt: site.hero.image.alt, credit: heroCredit },
    portrait: { file: 'home-hero-portrait.jpg', width: 1200, height: 1500, alt: site.hero.image.alt, credit: heroCredit },
  },
  categories,
  products,
};

// Pages
const pages = readdirSync(join(dir, 'pages'))
  .filter((f) => f.endsWith('.md'))
  .map((file) => {
    const { data, content } = matter(read('pages', file));
    return { slug: data.slug, title: data.title, description: data.description, html: marked.parse(content.trim()).trim() };
  })
  .sort((a, b) => a.slug.localeCompare(b.slug));

const write = (name, data) => writeFileSync(join(dir, name), JSON.stringify(data, null, 2) + '\n');
write('articles.json', articles);
write('catalog.json', catalog);
write('pages.json', pages);
write('credits.json', credits);
console.log(
  `${articles.length} articles, ${categories.length} categories, ${products.length} products, ${pages.length} pages, ${credits.length} photo credits -> content/*.json`,
);
