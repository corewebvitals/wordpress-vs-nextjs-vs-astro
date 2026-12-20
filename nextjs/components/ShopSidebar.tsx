import { A } from './A';
import { MiniProduct } from './MiniProduct';
import { categories, featured, products, url } from '@/lib/content';

export function ShopSidebar({ current }: { current?: string }) {
  return (
    <aside className="g sidebar" aria-label="Shop">
      <section className="widget box pad">
        <h2>Categories</h2>
        <ul className="widget__list">
          <li>
            <A href={url.shop()} aria-current={current === undefined ? 'page' : undefined}>
              All products <span className="muted sm">{products.length}</span>
            </A>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <A href={url.category(c.slug)} aria-current={current === c.slug ? 'page' : undefined}>
                {c.name} <span className="muted sm">{c.count}</span>
              </A>
            </li>
          ))}
        </ul>
      </section>
      <section className="widget box pad">
        <h2>Featured</h2>
        <ul className="g">
          {featured.slice(0, 4).map((p) => (
            <MiniProduct key={p.slug} product={p} />
          ))}
        </ul>
      </section>
    </aside>
  );
}
