import { A } from '@/components/A';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Img } from '@/components/Img';
import { JournalSidebar } from '@/components/JournalSidebar';
import { ProductCard } from '@/components/ProductCard';
import { POST_SIZES, articles, productBySlug, url } from '@/lib/content';

export const revalidate = 3600;
export const dynamicParams = false; // a path that was not built is a 404 straight from the prerendered not-found page
export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = articles.find((x) => x.slug === slug);
  return a ? { title: a.title, description: a.excerpt } : {};
}

export default async function Post({ params }: Props) {
  const { slug } = await params;
  const a = articles.find((x) => x.slug === slug);
  if (!a) notFound();
  const gear = a.relatedProducts.map(productBySlug);
  return (
    <div className="wrap">
      <Breadcrumbs
        items={[{ name: 'Home', href: url.home }, { name: 'Journal', href: url.journal() }, { name: a.category, href: url.journalCategory(a.categorySlug) }, { name: a.title }]}
      />
      <div className="layout layout--right">
        <article className="layout__main">
          <header className="post-header g gs">
            <p className="up accent">
              <A href={url.journalCategory(a.categorySlug)}>{a.category}</A>
            </p>
            <h1>{a.title}</h1>
            <p className="muted meta">
              By {a.author} · <time dateTime={a.date}>{a.dateDisplay}</time> · {a.readingTime} min read
            </p>
          </header>
          <figure className="post-hero">
            <Img className="ofc ar32" file={a.image.file} alt={a.image.alt} sizes={POST_SIZES} priority />
            <figcaption className="muted sm">
              Photo: <A href={a.image.credit.url} rel="nofollow">{a.image.credit.author}</A> (Unsplash)
            </figcaption>
          </figure>
          <div className="prose" dangerouslySetInnerHTML={{ __html: a.html }} />
          {gear.length > 0 && (
            <section className="gear">
              <h2>Gear for this</h2>
              <ul className="product-grid">
                {gear.map((p) => (
                  <ProductCard key={p.slug} product={p} />
                ))}
              </ul>
            </section>
          )}
        </article>
        <div className="layout__side">
          <JournalSidebar current={a.categorySlug} products={a.relatedProducts} />
        </div>
      </div>
    </div>
  );
}
