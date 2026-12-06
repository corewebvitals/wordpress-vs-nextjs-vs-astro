import { Breadcrumbs } from './Breadcrumbs';
import { Pagination } from './Pagination';
import { ProductCard } from './ProductCard';
import { ShopSidebar } from './ShopSidebar';
import { url, type Product } from '@/lib/content';

type Props = {
  title: string;
  intro: string;
  items: Product[]; // the products on this page
  total: number; // all products in this listing
  first: number; // 1-based number of the first product on this page
  page?: number;
  pages?: number;
  category?: string;
};

export function ShopListing({ title, intro, items, total, first, page = 1, pages = 1, category }: Props) {
  const crumbs = category
    ? [{ name: 'Home', href: url.home }, { name: 'Shop', href: url.shop() }, { name: title }]
    : [{ name: 'Home', href: url.home }, { name: 'Shop' }];
  const last = first + items.length - 1;
  return (
    <div className="wrap">
      <Breadcrumbs items={crumbs} />
      <div className="layout">
        <div className="layout__main">
          <header className="page-head g gs">
            <h1>{title}</h1>
            <p>{intro}</p>
          </header>
          <p className="muted sm">{total > items.length ? `Showing ${first}–${last} of ${total} products` : `${total} products`}</p>
          <ul className="product-grid">
            {/* At 390x844 the first four cards are on screen, all the same size: any of them can be the LCP element.
                All four get fetchpriority high; the first six (two rows on a desktop) load eagerly, the rest lazily. */}
            {items.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 4} eager={i < 6} />
            ))}
          </ul>
          <Pagination current={page} total={pages} href={url.shop} label="Shop pages" />
        </div>
        <div className="layout__side">
          <ShopSidebar current={category} />
        </div>
      </div>
    </div>
  );
}
