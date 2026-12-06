'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { safeUrl } from '@/lib/store';
import { AddToCart } from './AddToCart';

// The /search/ page: a static shell with skeleton cards (the same HTML for every query); the results come from one
// server query per search (app/api/search) and are rendered here with the same markup and rules as shared/site.js.
type Img = { src: string; srcset: string; width: number; height: number; alt: string };
type SearchProduct = {
  id: number; sku: string; name: string; url: string; category: string; short: string; price: number;
  regularPrice: number | null; priceDisplay: string; regularPriceDisplay: string | null; inStock: boolean;
  hasSizes: boolean; image: Img; cartImage: string;
};
type SearchPost = { title: string; url: string; category: string; excerpt: string; dateDisplay: string; date: string; readingTime: number; image: Img };
type Results = { products: SearchProduct[]; posts: SearchPost[] };
type Found = { q: string; products: SearchProduct[]; posts: SearchPost[] } | { q: string; error: true } | { q: ''; empty: true };

const API = '/nextjs/api/search'; // next.config basePath + app/api/search
const CARD_SIZES = '(min-width: 1240px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)';
const POST_CARD_SIZES = '(min-width: 1240px) 387px, (min-width: 1024px) 31vw, (min-width: 640px) calc(50vw - 30px), calc(100vw - 40px)';

const get = async (query: string): Promise<Results> => {
  const res = await fetch(API + query);
  if (!res.ok) throw new Error(`search ${res.status}`);
  return res.json();
};
const prerendering = () => (document as Document & { prerendering?: boolean }).prerendering === true;

// The first query starts when this module is evaluated, not after hydration: the request goes out as early as the
// script allows, and it is <api> + location.search exactly, the URL proxy.ts preloads, so the preload is used.
// A prerendered page has no query yet (it gets one on activation) and asks nothing here.
let early: { query: string; results: Promise<Results> } | undefined;
if (typeof window !== 'undefined' && !prerendering() && new URLSearchParams(location.search).get('q')?.trim()) {
  early = { query: location.search, results: get(location.search) };
  early.results.catch(() => {}); // the search reports a failure when it reads this; not an unhandled rejection
}

// The first row of results holds the LCP image: those load first
function ProductResult({ p, first }: { p: SearchProduct; first: boolean }) {
  return (
    <li className="product-card">
      <a href={safeUrl(p.url)}>
        <div className="product-card__media box ar1">
          <img className="ofc" src={safeUrl(p.image.src)} srcSet={p.image.srcset} sizes={CARD_SIZES} alt={p.image.alt} width={p.image.width} height={p.image.height} fetchPriority={first ? 'high' : undefined} decoding="async" />
          {!p.inStock ? <span className="badge">Out of stock</span> : p.regularPrice ? <span className="badge badge--sale">Sale</span> : null}
        </div>
        <p className="product-card__cat up muted">{p.category}</p>
        <h3>{p.name}</h3>
      </a>
      <p className="price">
        {p.regularPrice ? (
          <>
            <del>{p.regularPriceDisplay}</del> <ins>{p.priceDisplay}</ins>
          </>
        ) : (
          p.priceDisplay
        )}
      </p>
      {!p.inStock ? (
          <a className="btn btn--secondary btn--small" href={safeUrl(p.url)}>View product</a>
        ) : p.hasSizes ? (
          <a className="btn btn--secondary btn--small" href={safeUrl(p.url)}>Choose size</a>
        ) : (
          <AddToCart product={{ id: p.id, sku: p.sku, name: p.name, price: p.price, url: p.url, image: p.cartImage }} />
      )}
    </li>
  );
}

function PostResult({ a }: { a: SearchPost }) {
  return (
    <li className="post-card">
      <a className="box" href={safeUrl(a.url)}>
        <img className="ofc ar32" src={safeUrl(a.image.src)} srcSet={a.image.srcset} sizes={POST_CARD_SIZES} alt={a.image.alt} width={a.image.width} height={a.image.height} loading="lazy" decoding="async" />
        <div className="g post-card__body">
          <p className="up accent">{a.category}</p>
          <h3>{a.title}</h3>
          <p className="muted">{a.excerpt}</p>
          <p className="muted sm">
            <time dateTime={a.date}>{a.dateDisplay}</time> · {a.readingTime} min read
          </p>
        </div>
      </a>
    </li>
  );
}

const Skeleton = () => (
  <div aria-hidden="true">
    <ul className="product-grid product-grid--4">
      {Array.from({ length: 8 }, (_, i) => (
        <li className="product-card product-card--skeleton" key={i}>
          <div className="product-card__media box ar1 skeleton"></div>
          <p className="product-card__cat skeleton"></p>
          <h3 className="skeleton"></h3>
          <p className="price skeleton"></p>
          <span className="btn btn--small skeleton"></span>
        </li>
      ))}
    </ul>
  </div>
);

export function SearchPage({ searchUrl, children }: { searchUrl: string; children: React.ReactNode }) {
  const [status, setStatus] = useState('');
  const [found, setFound] = useState<Found | null>(null); // null: the skeleton (server HTML, before the first search)
  const input = useRef<HTMLInputElement>(null);
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // query: the query string to send (location.search on page load, so a preload of it is used)
  async function runSearch(raw: string, query = `?q=${encodeURIComponent(raw.trim())}`) {
    const mine = ++run.current;
    const pending = early?.query === query ? early.results : undefined;
    early = undefined;
    const q = raw.trim();
    if (!q) {
      setStatus('');
      setFound({ q: '', empty: true });
      return;
    }
    setStatus(`Searching for “${q}”…`);
    let result;
    try {
      result = await (pending || get(query));
    } catch {
      if (mine === run.current) setStatus('Search is not available right now. Please try again.');
      return;
    }
    if (mine !== run.current) return; // a newer query is on its way
    const n = result.products.length + result.posts.length;
    setStatus(n ? `${n} ${n === 1 ? 'result' : 'results'} for “${q}”` : `No results for “${q}”`);
    setFound({ q, ...result });
  }
  const setUrl = (q: string) => history.replaceState(null, '', q ? `?q=${encodeURIComponent(q)}` : location.pathname);

  useEffect(() => {
    const start = () => {
      const q = new URLSearchParams(location.search).get('q') || '';
      if (input.current) input.current.value = q;
      runSearch(q, location.search);
    };
    // A prerendered /search/ has no query yet: it gets one when the visitor's search activates it
    if (prerendering()) document.addEventListener('prerenderingchange', start, { once: true });
    else start();
    const onShow = (event: PageTransitionEvent) => event.persisted && start();
    addEventListener('pageshow', onShow);
    return () => {
      document.removeEventListener('prerenderingchange', start);
      removeEventListener('pageshow', onShow);
      clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearTimeout(timer.current);
    const q = input.current!.value.trim();
    setUrl(q);
    runSearch(q);
  }

  let results: React.ReactNode = <Skeleton />;
  if (found && 'empty' in found) {
    results = <div className="search-empty box muted"><p>Search the shop and the journal: a product, a category or a topic.</p></div>;
  } else if (found && 'products' in found) {
    const n = found.products.length + found.posts.length;
    results = n ? (
      <>
        {found.products.length > 0 && (
          <div>
            <h2>Products ({found.products.length})</h2>
            <ul className="product-grid product-grid--4">
              {found.products.map((p, i) => <ProductResult p={p} first={i < 2} key={p.id} />)}
            </ul>
          </div>
        )}
        {found.posts.length > 0 && (
          <div>
            <h2>From the journal ({found.posts.length})</h2>
            <ul className="post-grid post-grid--3">
              {found.posts.map((a) => <PostResult a={a} key={a.url} />)}
            </ul>
          </div>
        )}
      </>
    ) : (
      <div className="search-empty box muted"><p>Nothing matches “{found.q}”. Try a shorter word, or browse the shop by category.</p></div>
    );
  }

  return (
    <div className="wrap" data-search-page="" data-search-api={API}>
      {children}
      <form className="fx search-form" role="search" action={searchUrl} method="get" data-search-form="" onSubmit={submit}>
        <label className="sr" htmlFor="search-q">Search products and journal</label>
        <input
          className="input"
          id="search-q"
          type="search"
          name="q"
          placeholder="Boots, compass, rain…"
          autoComplete="off"
          ref={input}
          onInput={() => {
            clearTimeout(timer.current);
            timer.current = setTimeout(() => {
              const q = input.current!.value.trim();
              setUrl(q);
              runSearch(q);
            }, 200);
          }}
        />
        <button className="btn btn--primary" type="submit">Search</button>
      </form>
      <p className="search-status muted" data-search-status="" role="status" aria-live="polite">{status}</p>
      <div className="search-results g" data-search-results="">{results}</div>
    </div>
  );
}
