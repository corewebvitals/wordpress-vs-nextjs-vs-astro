import { A } from '@/components/A';
import { Icon } from '@/components/Icon';
import { Img } from '@/components/Img';
import { Newsletter } from '@/components/Newsletter';
import { PostCard } from '@/components/PostCard';
import { ProductCard } from '@/components/ProductCard';
import { getImageProps } from 'next/image';
import { preload } from 'react-dom';
import { CATEGORY_SIZES, HERO_LANDSCAPE_MEDIA, HERO_PORTRAIT_MEDIA, HERO_SIZES, articles, catalog, categories, featured, img, site, url } from '@/lib/content';
import { Stylesheets } from '@/components/Stylesheets';
import { SHOP_CSS } from '@/lib/css-map';

export const revalidate = 3600; // ISR: prerendered at build, regenerated at most once an hour

const icons = ['truck', 'return', 'chat'] as const;

// The hero, the documented next/image art-direction pattern: getImageProps for both crops, one <picture>.
const landscape = getImageProps({ ...img(catalog.hero.image.file), alt: catalog.hero.image.alt, sizes: HERO_SIZES }).props;
const portrait = getImageProps({ src: img(catalog.hero.portrait.file).src, width: 384, height: 480, alt: '' }).props;

export default function Home() {
  // An <img> inside <picture> gets no automatic preload from React, so a phone never preloads the landscape. Our own
  // two, one per media query, land where React prints image preloads: after the fonts, before the stylesheets.
  preload(portrait.src, { as: 'image', imageSrcSet: portrait.srcSet, fetchPriority: 'high', media: HERO_PORTRAIT_MEDIA });
  preload(landscape.src, { as: 'image', imageSrcSet: landscape.srcSet, imageSizes: HERO_SIZES, fetchPriority: 'high', media: HERO_LANDSCAPE_MEDIA });
  return (
    <>
      <Stylesheets files={SHOP_CSS} />
      <section className="hero">
        {/* The LCP element: eager, fetchpriority high, preloaded above per media query. */}
        <picture>
          <source media={HERO_PORTRAIT_MEDIA} srcSet={portrait.srcSet} />
          <img {...landscape} className="hero__img ofc" loading="eager" fetchPriority="high" decoding="async" />
        </picture>
        <div className="wrap hero__content">
          <h1>{site.hero.title}</h1>
          <p>{site.hero.text}</p>
          <div className="fx wr">
            <A className="btn btn--primary" href={url.shop()}>Shop all gear</A>
            <A className="btn" href={url.journal()}>Read the journal</A>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="section">
          <div className="fx sb section-head">
            <h2>Shop by category</h2>
            <A href={url.shop()}>All products</A>
          </div>
          <ul className="category-grid">
            {categories.map((c) => (
              <li key={c.slug}>
                <A href={url.category(c.slug)}>
                  <Img className="ofc ar32" file={c.image.file} alt="" sizes={CATEGORY_SIZES} />
                  <span>{c.name}</span>
                </A>
              </li>
            ))}
          </ul>
        </section>

        <section className="section">
          <div className="fx sb section-head">
            <h2>Featured gear</h2>
            <A href={url.shop()}>Shop all</A>
          </div>
          <ul className="product-grid product-grid--4">
            {featured.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </ul>
        </section>

        <section className="section" aria-label="Why shop with us">
          <ul className="usps box pad g">
            {site.usps.map((u, i) => (
              <li className="fx usp" key={u.title}>
                <Icon name={icons[i]} />
                <div>
                  <strong>{u.title}</strong>
                  <span className="muted">{u.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="section">
          <div className="fx sb section-head">
            <h2>From the journal</h2>
            <A href={url.journal()}>All posts</A>
          </div>
          <ul className="post-grid post-grid--3">
            {articles.slice(0, 3).map((a) => (
              <PostCard key={a.slug} article={a} />
            ))}
          </ul>
        </section>

        <section className="section">
          <div className="signup g">
            <div>
              <h2>One useful email a month</h2>
              <p>New gear and a short note from the trail. No spam, unsubscribe any time.</p>
            </div>
            <Newsletter id="home-email" />
          </div>
        </section>
      </div>
    </>
  );
}
