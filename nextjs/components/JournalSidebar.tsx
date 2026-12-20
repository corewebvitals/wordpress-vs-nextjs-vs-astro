import { A } from './A';
import { MiniProduct } from './MiniProduct';
import { JOURNAL_CATEGORIES, articles, featured, productBySlug, url } from '@/lib/content';

export function JournalSidebar({ current, products: slugs }: { current?: string; products?: string[] }) {
  const shop = slugs?.length ? slugs.map(productBySlug) : featured.slice(0, 3);
  return (
    <aside className="g sidebar" aria-label="Journal">
      <section className="widget box pad">
        <h2>Topics</h2>
        <ul className="widget__list">
          <li>
            <A href={url.journal()} aria-current={current === undefined ? 'page' : undefined}>
              All posts <span className="muted sm">{articles.length}</span>
            </A>
          </li>
          {JOURNAL_CATEGORIES.map((c) => (
            <li key={c.slug}>
              <A href={url.journalCategory(c.slug)} aria-current={current === c.slug ? 'page' : undefined}>
                {c.name} <span className="muted sm">{c.count}</span>
              </A>
            </li>
          ))}
        </ul>
      </section>
      <section className="widget box pad">
        <h2>Recent posts</h2>
        <ul className="widget__list">
          {articles.slice(0, 5).map((a) => (
            <li key={a.slug}>
              <A href={url.post(a.slug)}>{a.title}</A>
            </li>
          ))}
        </ul>
      </section>
      <section className="widget box pad">
        <h2>From the shop</h2>
        <ul className="g">
          {shop.map((p) => (
            <MiniProduct key={p.slug} product={p} />
          ))}
        </ul>
      </section>
    </aside>
  );
}
