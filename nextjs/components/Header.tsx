'use client';
// The interactive bits of the header: the header element itself (it carries "is-search-open"), the search toggle,
// the header search form, the menu button and the cart button with its count. The rest of the header is
// server-rendered children.
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from './Icon';
import { base } from '@/lib/base';
import { cartActions, setUi, useCart, useUi } from '@/lib/store';

export function HeaderShell({ children }: { children: React.ReactNode }) {
  const { search } = useUi();
  // The layout stays in place between pages (client-side navigation): close the menu, the search and the drawer when
  // the page changes, as a new page load would.
  const pathname = usePathname();
  useEffect(() => setUi({ menu: false, search: false, drawer: false }), [pathname]);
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

// The header search goes to /search/?q=... as a client-side navigation (router.push): the server renders the results
// for that query, and React, the layout and the cart stay in memory. Not on /search/ itself: that page searches in
// place, and there a submit is the plain form GET.
export function HeaderSearch({ action, children }: { action: string; children: React.ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const onSearchPage = () => document.querySelector('[data-search-page]') !== null;
  return (
    <form
      className="header-search"
      id="header-search"
      role="search"
      action={action}
      method="get"
      ref={form}
      onSubmit={(event) => {
        const q = (form.current!.elements.namedItem('q') as HTMLInputElement).value.trim();
        if (!q || onSearchPage()) return;
        event.preventDefault();
        setUi({ search: false });
        router.push(`${new URL(form.current!.action).pathname.slice(base.length - 1)}?q=${encodeURIComponent(q)}`);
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
