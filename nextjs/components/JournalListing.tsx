import { Breadcrumbs } from './Breadcrumbs';
import { JournalSidebar } from './JournalSidebar';
import { Pagination } from './Pagination';
import { PostCard } from './PostCard';
import { url, type Article } from '@/lib/content';

type Props = { title: string; intro: string; items: Article[]; page?: number; pages?: number; category?: string };

export function JournalListing({ title, intro, items, page = 1, pages = 1, category }: Props) {
  const crumbs = category
    ? [{ name: 'Home', href: url.home }, { name: 'Journal', href: url.journal() }, { name: title }]
    : [{ name: 'Home', href: url.home }, { name: 'Journal' }];
  return (
    <div className="wrap">
      <Breadcrumbs items={crumbs} />
      <div className="layout layout--right">
        <div className="layout__main">
          <header className="page-head g gs">
            <h1>{title}</h1>
            <p>{intro}</p>
          </header>
          <ul className="post-grid">
            {items.map((a, i) => (
              <PostCard key={a.slug} article={a} priority={i === 0} />
            ))}
          </ul>
          <Pagination current={page} total={pages} href={url.journal} label="Journal pages" />
        </div>
        <div className="layout__side">
          <JournalSidebar current={category} />
        </div>
      </div>
    </div>
  );
}
