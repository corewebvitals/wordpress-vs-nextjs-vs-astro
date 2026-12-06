'use client';
// The cart and the open/closed state of the overlays: one small external store that every client component reads
// with useSyncExternalStore (no provider around the layout, so the server components stay server components).
// The cart is kept in localStorage with the same key and format as the Astro build's local adapter
// (shared/site.js): `fieldnote-cart` = { v: 1, items: CartItem[] }.
import { useSyncExternalStore } from 'react';

export type Product = { id: number; sku: string; name: string; price: number; url: string; image: string };
export type CartItem = Product & { key: string; size: string | null; qty: number };
export type Cart = { items: CartItem[]; count: number; subtotal: number };
type Ui = { menu: boolean; drawer: boolean; drawerRendered: boolean; search: boolean };

const CART_KEY = 'fieldnote-cart';
export const FREE_SHIPPING_FROM = 7500; // the same numbers as catalog.json "shipping"
export const SHIPPING_COST = 495;
export const money = (cents: number) => `€${(cents / 100).toFixed(2)}`;
export const yieldToMain = (): Promise<void> =>
  (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler?.yield?.() ??
  new Promise((resolve) => setTimeout(resolve, 0));

const clean = (i: Partial<CartItem>): CartItem => ({
  key: String(i.key), id: Number(i.id), sku: String(i.sku ?? ''), name: String(i.name ?? ''), url: String(i.url ?? ''),
  image: String(i.image ?? ''), size: i.size ? String(i.size) : null, price: Math.max(0, Math.round(Number(i.price) || 0)),
  qty: Math.min(99, Math.max(1, Math.round(Number(i.qty) || 1))),
});
function read(): CartItem[] {
  try {
    const data = JSON.parse(localStorage.getItem(CART_KEY) ?? 'null');
    return Array.isArray(data?.items) ? data.items.map(clean) : [];
  } catch {
    return [];
  }
}
const summary = (items: CartItem[]): Cart => ({
  items,
  count: items.reduce((n, i) => n + i.qty, 0),
  subtotal: items.reduce((n, i) => n + i.qty * i.price, 0),
});

// ---- the store ----------------------------------------------------------------------------------------------------
let cart: Cart | null = null; // null until read in the browser (the server and the hydration render have no cart)
let ui: Ui = { menu: false, drawer: false, drawerRendered: false, search: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function save(items: CartItem[]) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify({ v: 1, items }));
  } catch {} // private mode or full storage: the cart still works for this page
  cart = summary(items);
  emit();
}
// Read the cart again: on activation of a prerendered page, on a bfcache restore and when another tab changed it.
export function refresh() {
  cart = summary(read());
  emit();
}

let started = false;
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started && typeof window !== 'undefined') {
    started = true;
    if ((document as Document & { prerendering?: boolean }).prerendering) {
      document.addEventListener('prerenderingchange', refresh, { once: true });
    }
    addEventListener('pageshow', (event) => event.persisted && refresh());
    addEventListener('storage', (event) => (event.key === null || event.key === CART_KEY) && refresh());
  }
  return () => listeners.delete(listener);
}
const getCart = () => (cart ??= summary(read()));

export const useCart = () => useSyncExternalStore(subscribe, getCart, () => null);
export const useUi = () => useSyncExternalStore(subscribe, () => ui, () => ui);

export function setUi(patch: Partial<Ui>) {
  ui = { ...ui, ...patch };
  emit();
}

export const cartActions = {
  add(product: Product, qty: number, size: string | null) {
    const items = read();
    const key = `${product.id}|${size || ''}`;
    const line = items.find((i) => i.key === key);
    if (line) line.qty = Math.min(99, line.qty + qty);
    else items.push(clean({ ...product, key, size: size || null, qty }));
    save(items);
  },
  update(key: string, qty: number) {
    const items = read();
    const line = items.find((i) => i.key === key);
    if (line) line.qty = Math.min(99, qty);
    save(qty > 0 ? items : items.filter((i) => i.key !== key));
  },
  remove: (key: string) => save(read().filter((i) => i.key !== key)),
  clear: () => save([]),
  load: () => {
    refresh();
    return cart!;
  },
};

// Add to cart: the drawer opens and the line is in it in the same frame.
export function addToCart(product: Product, qty: number, size: string | null) {
  ui = { ...ui, drawer: true, drawerRendered: true };
  cartActions.add(product, qty, size);
}

export const totalsOf = (c: Cart | null) => {
  const subtotal = c?.subtotal || 0;
  const shipping = !c?.count || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST;
  return { subtotal, shipping, total: subtotal + shipping };
};
export const shippingNote = (c: Cart | null) => {
  if (!c?.count) return '';
  const left = FREE_SHIPPING_FROM - c.subtotal;
  return left > 0 ? `Add ${money(left)} more for free shipping.` : 'Your order ships free.';
};
export const lineMeta = (i: CartItem) => [i.size ? `Size ${i.size}` : '', `${i.qty} × ${money(i.price)}`].filter(Boolean).join(' · ');
// Never a javascript: URL from storage
export const safeUrl = (u: string) => (/^(\/(?!\/)|https?:\/\/)/.test(String(u)) ? u : '#');

// Client-side form validation, the same rules as shared/site.js: every field that can validate and has an id;
// the message comes from data-error or the browser. Returns the errors per id and focuses the first one.
export function validate(form: HTMLFormElement): Record<string, string> {
  const errors: Record<string, string> = {};
  let first: HTMLElement | null = null;
  for (const el of Array.from(form.elements) as (HTMLInputElement & { willValidate: boolean })[]) {
    if (!el.willValidate || !el.id) continue;
    const ok = el.checkValidity();
    errors[el.id] = ok ? '' : el.dataset.error || el.validationMessage;
    if (!ok && !first) first = el;
  }
  (first as HTMLElement | null)?.focus();
  return errors;
}
