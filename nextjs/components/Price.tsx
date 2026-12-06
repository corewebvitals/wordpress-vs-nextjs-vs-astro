import type { Product } from '@/lib/content';

export function Price({ product: p, className }: { product: Product; className?: string }) {
  return (
    <p className={`price ${className ?? ''}`.trim()}>
      {p.onSale ? (
        <>
          <del>{p.regularPriceDisplay}</del> <ins>{p.priceDisplay}</ins>
        </>
      ) : (
        p.priceDisplay
      )}
    </p>
  );
}
