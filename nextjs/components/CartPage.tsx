'use client';
import { A } from './A';
import { startTransition, useEffect, useState } from 'react';
import { Totals } from './Checkout';
import { cartActions, money, safeUrl, shippingNote, totalsOf, useCart, yieldToMain, type CartItem } from '@/lib/store';

const CHUNK = 20; // the first 20 lines in one go (every cart in practice); the rest after a yield each

// The cart page, rendered in the browser from the visitor's cart. The box keeps its min-height (CSS) meanwhile.
export function CartPage({ shopUrl, checkoutUrl }: { shopUrl: string; checkoutUrl: string }) {
  const cart = useCart();
  const [shown, setShown] = useState(CHUNK);
  const [removing, setRemoving] = useState<string | null>(null);
  const total = cart?.items.length ?? 0;
  useEffect(() => {
    if (total <= shown) return;
    let live = true;
    yieldToMain().then(() => live && startTransition(() => setShown((n) => n + CHUNK)));
    return () => {
      live = false;
    };
  }, [total, shown]);

  let content: React.ReactNode = null;
  if (cart && !cart.items.length) {
    content = (
      <div className="cart-empty box">
        <p>Your cart is empty.</p>
        <A className="btn btn--primary" href={safeUrl(shopUrl)}>Go to the shop</A>
      </div>
    );
  } else if (cart) {
    const t = totalsOf(cart);
    const line = (i: CartItem) => (
      <li className="item" data-key={i.key} key={i.key} style={removing === i.key ? { opacity: 0.4 } : undefined}>
        <A href={safeUrl(i.url)} tabIndex={-1}>
          <img className="ofc r" src={safeUrl(i.image)} alt="" width="88" height="88" />
        </A>
        <div>
          <A className="item__name" href={safeUrl(i.url)}>{i.name}</A>
          {i.size && <p className="muted sm">Size {i.size}</p>}
          <p className="muted sm">{money(i.price)} each</p>
        </div>
        <div className="fx wr cart-line__controls">
          <div className="qty qty--small">
            <button type="button" data-cart-qty="-1" aria-label={`One less ${i.name}`} onClick={() => cartActions.update(i.key, i.qty - 1)}>−</button>
            <span className="qty__value" aria-label="Quantity">{i.qty}</span>
            <button type="button" data-cart-qty="1" aria-label={`One more ${i.name}`} onClick={() => cartActions.update(i.key, i.qty + 1)}>+</button>
          </div>
          <button
            className="link-btn muted sm"
            type="button"
            data-cart-remove=""
            aria-label={`Remove ${i.name}`}
            onClick={() => {
              setRemoving(i.key);
              cartActions.remove(i.key);
            }}
          >
            Remove
          </button>
          <p className="cart-line__total">{money(i.price * i.qty)}</p>
        </div>
      </li>
    );
    content = (
      <div className="split cart-layout">
        <ul className="cart-lines box">{cart.items.slice(0, shown).map(line)}</ul>
        <aside className="cart-totals box pad" aria-label="Order total">
          <h2>Order total</h2>
          <Totals t={t} />
          <p className="cart-totals__note muted sm">{shippingNote(cart)}</p>
          <A className="btn btn--primary btn--block" href={safeUrl(checkoutUrl)}>Proceed to checkout</A>
        </aside>
      </div>
    );
  }
  return (
    <div className="cart-page" data-cart-page="" data-shop-url={shopUrl} data-checkout-url={checkoutUrl} aria-live="polite">
      {content}
    </div>
  );
}
