import { A } from '@/components/A';
import type { Metadata } from 'next';
import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { BuyForm } from '@/components/BuyForm';
import { Gallery } from '@/components/Gallery';
import { Img } from '@/components/Img';
import { Price } from '@/components/Price';
import { ProductCard } from '@/components/ProductCard';
import { PRODUCT_SIZES, cartImage, products, relatedProducts, url } from '@/lib/content';
import { Stylesheets } from '@/components/Stylesheets';
import { SHOP_CSS } from '@/lib/css-map';

export const revalidate = 3600;
export const dynamicParams = false; // a path that was not built is a 404 straight from the prerendered not-found page
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  return p ? { title: p.name, description: p.short } : {};
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const href = url.product(p.slug);
  // One credit line for the photos on this page (CC BY needs it; CC0 and public domain get one too)
  const credits = p.images.map((i) => i.credit);
  return (
    <>
      <Stylesheets files={SHOP_CSS} />
      <div className="wrap">
        <Breadcrumbs
          items={[{ name: 'Home', href: url.home }, { name: 'Shop', href: url.shop() }, { name: p.categoryName, href: url.category(p.category) }, { name: p.name }]}
        />
        <div className="split product">
          <Gallery
            slides={p.images.map((image, i) => (
              <Img key={image.file} className="ofc" file={image.file} alt={image.alt} sizes={PRODUCT_SIZES} priority={i === 0} />
            ))}
            thumbs={p.images.map((image) => (
              <Img key={image.file} className="ofc" file={image.file} alt="" sizes="72px" />
            ))}
          >
            <p className="gallery__credit muted">
              {credits.length > 1 ? 'Photos' : 'Photo'}:{' '}
              {credits.map((c, i) => (
                <Fragment key={i}>
                  {i > 0 && '; '}
                  <A href={c.url} rel="nofollow">{c.author}</A>,{' '}
                  {c.licenseUrl ? <A href={c.licenseUrl} rel="license nofollow">{c.license}</A> : c.license}
                </Fragment>
              ))}
              . A demo photo, not this exact product.
            </p>
          </Gallery>
          <div className="product__summary g">
            <p className="up accent">
              <A href={url.category(p.category)}>{p.categoryName}</A>
            </p>
            <h1>{p.name}</h1>
            <Price product={p} />
            <p className="product__short muted">{p.short}</p>
            <p className="muted sm">SKU {p.sku}</p>
            <BuyForm
              product={{ id: p.id, sku: p.sku, name: p.name, price: p.price, url: href, image: cartImage(p) }}
              sizes={p.sizes ?? null}
              sizeLabel={p.sizeLabel ?? null}
              inStock={p.inStock}
            />
            {p.inStock ? (
              <p className="stock accent">In stock: ordered before 15:00, shipped today</p>
            ) : (
              <p className="stock stock--out">Out of stock: back soon</p>
            )}
            <ul className="product__usps g gs muted">
              <li>Free shipping over €75, otherwise €4.95</li>
              <li>30 days to return it, unworn</li>
              <li>2-year warranty</li>
            </ul>
          </div>
        </div>
        <div className="split product-details">
          <section className="prose" dangerouslySetInnerHTML={{ __html: `<h2>About this product</h2>${p.html}` }} />
          <section>
            <h2>Specifications</h2>
            <table className="specs box">
              <tbody>
                {p.specs.map(([label, value]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
        <section className="section">
          <div className="fx sb section-head">
            <h2>More {p.categoryName.toLowerCase()}</h2>
            <A href={url.category(p.category)}>All {p.categoryName.toLowerCase()}</A>
          </div>
          <ul className="product-grid product-grid--4">
            {relatedProducts(p).map((r) => (
              <ProductCard key={r.slug} product={r} />
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
