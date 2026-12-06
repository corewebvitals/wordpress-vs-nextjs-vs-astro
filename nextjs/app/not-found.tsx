import type { Metadata } from 'next';
import { categories, url } from '@/lib/content';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="wrap">
      <header className="page-head g gs">
        <h1>This page is not here</h1>
        <p>The link may be old, or the product sold out for good. Search for it, or start from one of these.</p>
      </header>
      <form className="fx search-form" role="search" action={url.search} method="get">
        <label className="sr" htmlFor="nf-q">Search products and journal</label>
        <input className="input" id="nf-q" type="search" name="q" placeholder="Boots, compass, rain…" />
        <button className="btn btn--primary" type="submit">Search</button>
      </form>
      <ul className="widget__list">
        <li>
          <a href={url.shop()}>All products</a>
        </li>
        {categories.map((c) => (
          <li key={c.slug}>
            <a href={url.category(c.slug)}>{c.name}</a>
          </li>
        ))}
        <li>
          <a href={url.journal()}>The journal</a>
        </li>
      </ul>
    </div>
  );
}
