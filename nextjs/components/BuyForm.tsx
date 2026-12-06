'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { addToCart, type Product } from '@/lib/store';

type Props = { product: Product; sizes: string[] | null; sizeLabel: string | null; inStock: boolean };

// The product page's form: size (when the product has sizes), quantity, Add to cart.
export function BuyForm({ product: p, sizes, sizeLabel, inStock }: Props) {
  const [message, setMessage] = useState('');
  const [sizeInvalid, setSizeInvalid] = useState<boolean | undefined>(undefined);
  const [added, setAdded] = useState(false);
  const qty = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const step = (by: number) => {
    const input = qty.current!;
    input.value = String(Math.min(Number(input.max) || 10, Math.max(1, (Number(input.value) || 1) + by)));
  };
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const size = event.currentTarget.elements.namedItem('size') as HTMLSelectElement | null;
    if (size && !size.value) {
      setMessage('Choose a size first.');
      setSizeInvalid(true);
      size.focus();
      return;
    }
    if (size) setSizeInvalid(false);
    setMessage('');
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1500);
    addToCart(p, Math.min(10, Math.max(1, Number(qty.current?.value) || 1)), size?.value || null);
  }

  return (
    <form
      className="buy-form box pad g"
      data-buy-form=""
      data-id={p.id}
      data-sku={p.sku}
      data-name={p.name}
      data-price={p.price}
      data-url={p.url}
      data-image={p.image}
      noValidate
      onSubmit={submit}
    >
      {sizes && (
        <div className="field g">
          <label htmlFor="size">{sizeLabel}</label>
          <select
            className="select"
            id="size"
            name="size"
            required
            disabled={!inStock}
            aria-invalid={sizeInvalid === undefined ? undefined : String(sizeInvalid) as 'true' | 'false'}
            onChange={(e) => {
              if (sizeInvalid && e.currentTarget.checkValidity()) {
                setSizeInvalid(false);
                setMessage('');
              }
            }}
          >
            <option value="">Choose a size</option>
            {sizes.map((s) => (
              <option value={s} key={s}>{s}</option>
            ))}
          </select>
        </div>
      )}
      <div className="fx">
        <div className="qty">
          <button type="button" data-qty-step="-1" aria-label="One less" onClick={() => step(-1)}>−</button>
          <input type="number" name="qty" defaultValue="1" min="1" max="10" inputMode="numeric" aria-label="Quantity" disabled={!inStock} ref={qty} />
          <button type="button" data-qty-step="1" aria-label="One more" onClick={() => step(1)}>+</button>
        </div>
        <button className="btn btn--primary" type="submit" disabled={!inStock}>
          {!inStock ? 'Out of stock' : added ? 'Added' : 'Add to cart'}
        </button>
      </div>
      <p className="buy-form__msg" data-buy-msg="" role="status" aria-live="polite">{message}</p>
    </form>
  );
}
