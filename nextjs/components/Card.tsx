import Image from 'next/image';
import Link from 'next/link';
import { CARD_SIZES, imageSrc, type Article } from '@/lib/content';

// No 'use client': a server component on the home and article pages, and part of the
// client bundle only where the archive filter renders it.
export function Card({ article, hidden = false }: { article: Article; hidden?: boolean }) {
  return (
    <li className="card" data-category={article.categorySlug} hidden={hidden}>
      <Link href={`/${article.slug}/`}>
        <Image
          src={imageSrc(article)}
          alt={article.image.alt}
          width={article.image.width}
          height={article.image.height}
          sizes={CARD_SIZES}
          loading="lazy"
        />
        <div className="card-body">
          <p className="eyebrow">{article.category}</p>
          <h3>{article.title}</h3>
          <p className="excerpt">{article.excerpt}</p>
          <p className="meta">
            <time dateTime={article.date}>{article.dateDisplay}</time> · {article.readingTime} min read
          </p>
        </div>
      </Link>
    </li>
  );
}
