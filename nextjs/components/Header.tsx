'use client';
// The interactive bits of the header: the header element itself (it carries "is-search-open"), the search toggle,
// the header search form, the menu button and the cart button with its count. The rest of the header is
// server-rendered children.
import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from './Icon';
import { cartActions, setUi, useCart, useUi } from '@/lib/store';

export function HeaderShell({ children }: { children: React.ReactNode }) {
  const { search } = useUi();
  useEffect(() => {
    if (!search) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setUi({ search: false });
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [search]);
  return <header className={search ? 'site-header is-search-open' : 'site-header'}>{children}</header>;
}

export function MenuButton() {
  const { menu } = useUi();
  return (
    <button className="icon-btn menu-toggle" type="button" aria-controls="mobile-menu" aria-expanded={menu} data-menu-open="" onClick={() => setUi({ menu: true })}>
      <Icon name="menu" />
      <span className="sr">Menu</span>
    </button>
  );
}

export function SearchToggle() {
  const { search } = useUi();
  return (
    <button
      className="icon-btn search-toggle"
      type="button"
      aria-controls="header-search"
      aria-expanded={search}
      data-search-toggle=""
      onClick={() => {
        flushSync(() => setUi({ search: !search }));
        if (!search) document.getElementById('header-search-q')?.focus();
      }}
    >
      <Icon name="search" />
      <span className="sr">Search</span>
    </button>
  );
}

// The header search prerenders /search/ as soon as the visitor starts a search: one prerender of the empty page (its
// HTML is the same for every query), which the search itself activates by navigating to /search/?q=... as a full page
// load (a client-side route change would leave the prerender unused). Not on /search/ itself: that page searches in
// place, and there a submit is the plain form GET. The same as shared/site.js "Header search".
export function HeaderSearch({ action, children }: { action: string; children: React.ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const prerendered = useRef(false);
  const onSearchPage = () => document.querySelector('[data-search-page]') !== null;
  return (
    <form
      className="header-search"
      id="header-search"
      role="search"
      action={action}
      method="get"
      ref={form}
      onFocus={() => {
        if (prerendered.current || onSearchPage() || !HTMLScriptElement.supports?.('speculationrules')) return;
        prerendered.current = true;
        const rules = document.createElement('script');
        rules.type = 'speculationrules';
        rules.textContent = JSON.stringify({
          prerender: [{ source: 'list', urls: [form.current!.action], expects_no_vary_search: 'params=("q")' }],
        });
        document.head.append(rules);
      }}
      onSubmit={(event) => {
        const q = (form.current!.elements.namedItem('q') as HTMLInputElement).value.trim();
        if (!q || onSearchPage()) return;
        event.preventDefault();
        location.assign(`${form.current!.action}?q=${encodeURIComponent(q)}`);
      }}
    >
      {children}
    </form>
  );
}

export function CartButton({ href }: { href: string }) {
  const cart = useCart();
  const count = cart?.count || 0;
  return (
    <a
      className="icon-btn cart-button"
      href={href}
      aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
      data-cart-open=""
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        setUi({ drawer: true, drawerRendered: true });
        cartActions.load(); // the stored cart, read again (another tab may have changed it)
      }}
    >
      <Icon name="cart" />
      <span className={count ? 'cart-button__count' : 'cart-button__count is-empty'} aria-hidden="true" data-cart-count="">
        {count > 99 ? '99+' : count}
      </span>
    </a>
  );
}
