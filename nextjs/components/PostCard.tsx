import { A } from './A';
import { Img } from './Img';
import { POST_CARD_SIZES, url, type Article } from '@/lib/content';

export function PostCard({ article: a, priority = false }: { article: Article; priority?: boolean }) {
  return (
    <li className="post-card">
      <A className="box" href={url.post(a.slug)}>
        <Img className="ofc ar32" file={a.image.file} alt={a.image.alt} sizes={POST_CARD_SIZES} priority={priority} />
        <div className="g post-card__body">
          <p className="up accent">{a.category}</p>
          <h3>{a.title}</h3>
          <p className="muted">{a.excerpt}</p>
          <p className="muted sm">
            <time dateTime={a.date}>{a.dateDisplay}</time> · {a.readingTime} min read
          </p>
        </div>
      </A>
    </li>
  );
}
