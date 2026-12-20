'use client';
import { A } from './A';
import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Field, clearWhenValid } from './Field';
import { cartActions, lineMeta, money, safeUrl, totalsOf, useCart, validate, yieldToMain } from '@/lib/store';

const countries = ['The Netherlands', 'Belgium', 'Germany', 'France', 'Luxembourg'];

// The demo checkout: validates the form, shows a confirmation and empties the cart. No order, no payment.
export function CheckoutForm({ shopUrl }: { shopUrl: string }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const thanks = useRef<HTMLDivElement>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(event.currentTarget);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    if (!cartActions.load().count) {
      setMessage('Your cart is empty: add something before you place the order.');
      return;
    }
    flushSync(() => setDone(true));
    thanks.current?.focus();
    scrollTo({ top: 0 });
    await yieldToMain(); // the confirmation is on screen; now empty the cart
    cartActions.clear();
  }
  const f = (id: string) => errors[id];
  return (
    <div>
      <form className="checkout-form g gl" data-checkout-form="" noValidate hidden={done} onSubmit={submit} onChange={(e) => clearWhenValid(e, errors, setErrors)}>
        <div className="note">
          <p>This is a demo shop: nothing is charged and nothing is sent. Placing the order only empties your cart.</p>
        </div>
        <fieldset>
          <legend>Contact</legend>
          <div className="g form-grid">
            <Field id="email" label="Email address" type="email" autoComplete="email" error="Enter an email address, like you@example.com." full message={f('email')} />
            <Field id="phone" label="Phone" type="tel" autoComplete="tel" required={false} full message={f('phone')} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Shipping address</legend>
          <div className="g form-grid">
            <Field id="first-name" label="First name" autoComplete="given-name" error="Enter your first name." message={f('first-name')} />
            <Field id="last-name" label="Last name" autoComplete="family-name" error="Enter your last name." message={f('last-name')} />
            <Field id="street" label="Street and number" autoComplete="street-address" error="Enter your street and house number." full message={f('street')} />
            <Field id="postcode" label="Postcode" autoComplete="postal-code" error="Enter your postcode." message={f('postcode')} />
            <Field id="city" label="City" autoComplete="address-level2" error="Enter your city." message={f('city')} />
            <Field id="country" label="Country" as="select" autoComplete="country-name" options={countries} value="The Netherlands" full message={f('country')} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Payment</legend>
          <div className="field g">
            <label>
              <input type="radio" name="payment" value="demo" defaultChecked /> Demo payment (nothing is charged)
            </label>
          </div>
        </fieldset>
        <button className="btn btn--primary btn--block" type="submit">Place order</button>
        <p className="form-msg" data-checkout-msg="" role="status" aria-live="polite">{message}</p>
      </form>
      <div className="note" data-checkout-done="" tabIndex={-1} hidden={!done} ref={thanks}>
        <h2>Thank you, your order is placed</h2>
        <p>
          This was a demo, so nothing was charged or sent, and your cart is empty again. <A href={shopUrl}>Back to the shop</A>.
        </p>
      </div>
    </div>
  );
}

// The order summary next to the form, from the visitor's cart (rendered in the browser; the box is empty on the server).
export function CheckoutSummary({ shopUrl }: { shopUrl: string }) {
  const cart = useCart();
  const items = cart?.items ?? [];
  const t = totalsOf(cart);
  return (
    <div data-checkout-summary="" data-shop-url={shopUrl}>
      {cart &&
        (items.length ? (
          <>
            <ul className="summary-lines">
              {items.map((i) => (
                <li className="item" key={i.key}>
                  <img className="ofc r" src={safeUrl(i.image)} alt="" width="56" height="56" />
                  <div>
                    {i.name}
                    <p className="muted sm">{lineMeta(i)}</p>
                  </div>
                  <strong>{money(i.price * i.qty)}</strong>
                </li>
              ))}
            </ul>
            <Totals t={t} />
          </>
        ) : (
          <p>
            Your cart is empty. <A href={safeUrl(shopUrl)}>Go to the shop</A>.
          </p>
        ))}
    </div>
  );
}

export function Totals({ t }: { t: ReturnType<typeof totalsOf> }) {
  return (
    <dl className="totals">
      <div className="fx sb">
        <dt>Subtotal</dt>
        <dd>{money(t.subtotal)}</dd>
      </div>
      <div className="fx sb">
        <dt>Shipping</dt>
        <dd>{t.shipping ? money(t.shipping) : 'Free'}</dd>
      </div>
      <div className="fx sb totals__total">
        <dt>Total</dt>
        <dd>{money(t.total)}</dd>
      </div>
    </dl>
  );
}
