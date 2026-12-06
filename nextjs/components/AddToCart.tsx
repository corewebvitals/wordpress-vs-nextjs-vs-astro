'use client';
import { useEffect, useRef, useState } from 'react';
import { addToCart, type Product } from '@/lib/store';

// The card's "Add to cart" button. The product data comes from the server-rendered page, never from user input.
export function AddToCart({ product: p }: { product: Product }) {
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      className="btn btn--primary btn--small"
      type="button"
      data-add-to-cart=""
      data-id={p.id}
      data-sku={p.sku}
      data-name={p.name}
      data-price={p.price}
      data-url={p.url}
      data-image={p.image}
      onClick={() => {
        setAdded(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setAdded(false), 1500);
        addToCart(p, 1, null);
      }}
    >
      {added ? 'Added' : 'Add to cart'}
    </button>
  );
}
