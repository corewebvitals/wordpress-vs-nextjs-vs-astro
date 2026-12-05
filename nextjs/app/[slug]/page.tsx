import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card } from '@/components/Card';
import { articles, imageSrc, POST_SIZES, related } from '@/lib/content';

export const revalidate = 3600; // ISR

// Every article is prerendered at build time; a new slug would render on first request and then be cached.
export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = articles.find((a) => a.slug === slug);
  return article ? { title: article.title, description: article.excerpt } : {};
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = articles.find((a) => a.slug === slug);
  if (!article) notFound();

  return (
    <>
      <article className="post wrap">
        <header className="post-header">
          <p className="eyebrow">
            <Link href={`/articles/#${article.categorySlug}`}>{article.category}</Link>
          </p>
          <h1>{article.title}</h1>
          <p className="lead">{article.excerpt}</p>
          <p className="meta">
            By {article.author} · <time dateTime={article.date}>{article.dateDisplay}</time> · {article.readingTime} min read
          </p>
        </header>
        <figure className="post-hero">
          <Image
            src={imageSrc(article)}
            alt={article.image.alt}
            width={article.image.width}
            height={article.image.height}
            sizes={POST_SIZES}
            loading="eager"
            fetchPriority="high"
          />
          <figcaption>
            Photo: <a href={article.image.credit.url}>{article.image.credit.author}</a> on Unsplash
          </figcaption>
        </figure>
        <div className="prose" dangerouslySetInnerHTML={{ __html: article.html }} />
      </article>

      <section className="related wrap">
        <h2>More in {article.category}</h2>
        <ul className="cards">
          {related(article).map((a) => (
            <Card key={a.slug} article={a} />
          ))}
        </ul>
      </section>
    </>
  );
}
