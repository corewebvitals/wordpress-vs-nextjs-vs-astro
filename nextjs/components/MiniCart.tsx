'use client';
import { A } from './A';
import { Overlay } from './Overlay';
import { cartActions, lineMeta, money, safeUrl, shippingNote, useCart, useUi } from '@/lib/store';

// The mini-cart drawer. Its list is rendered once it has been opened (the server prints it empty, like Astro).
export function MiniCart({ cartUrl, checkoutUrl }: { cartUrl: string; checkoutUrl: string }) {
  const cart = useCart();
  const { drawerRendered } = useUi();
  const c = drawerRendered ? cart : null;
  const items = c?.items ?? [];
  return (
    <Overlay id="mini-cart" side="right" which="drawer" title="Your cart" closeLabel="Close cart">
      <div className="overlay__body" data-mini-cart="" aria-live="polite">
        {c &&
          (items.length ? (
            <ul className="mini-cart__list">
              {items.map((i) => (
                <li className="item" data-key={i.key} key={i.key}>
                  <A href={safeUrl(i.url)} tabIndex={-1}>
                    <img className="ofc r" src={safeUrl(i.image)} alt="" width="64" height="64" />
                  </A>
                  <div>
                    <A className="item__name" href={safeUrl(i.url)}>{i.name}</A>
                    <p className="muted sm">{lineMeta(i)}</p>
                  </div>
                  <button className="link-btn muted sm" type="button" data-cart-remove="" aria-label={`Remove ${i.name}`} onClick={() => cartActions.remove(i.key)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mini-cart__empty muted">Your cart is empty.</p>
          ))}
      </div>
      <div className="g gs mini-cart__foot">
        <p className="fx sb">
          <span>Subtotal</span> <span data-cart-subtotal="">{money(c?.subtotal || 0)}</span>
        </p>
        <p className="muted sm" data-shipping-note="">{shippingNote(c)}</p>
        <A className="btn btn--primary btn--block" href={checkoutUrl}>Checkout</A>
        <A className="btn btn--secondary btn--block" href={cartUrl}>View cart</A>
      </div>
    </Overlay>
  );
}
