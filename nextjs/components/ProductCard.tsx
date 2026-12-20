import { A } from './A';
import { AddToCart } from './AddToCart';
import { Img } from './Img';
import { Price } from './Price';
import { CARD_SIZES, cartImage, url, type Product } from '@/lib/content';

// priority: may be the page's LCP image (fetchpriority high, eager); eager: in the first rows on screen
export function ProductCard({ product: p, priority = false, eager = false }: { product: Product; priority?: boolean; eager?: boolean }) {
  const href = url.product(p.slug);
  const image = p.images[0];
  return (
    <li className="product-card">
      <A href={href}>
        <div className="product-card__media box ar1">
          <Img className="ofc" file={image.file} alt={image.alt} sizes={CARD_SIZES} priority={priority} loading={eager ? 'eager' : 'lazy'} />
          {!p.inStock ? <span className="badge">Out of stock</span> : p.onSale && <span className="badge badge--sale">Sale</span>}
        </div>
        <p className="product-card__cat up muted">{p.categoryName}</p>
        <h3>{p.name}</h3>
      </A>
      <Price product={p} />
      {!p.inStock ? (
          <A className="btn btn--secondary btn--small" href={href}>View product</A>
        ) : p.sizes ? (
          <A className="btn btn--secondary btn--small" href={href}>Choose size</A>
        ) : (
          <AddToCart product={{ id: p.id, sku: p.sku, name: p.name, price: p.price, url: href, image: cartImage(p) }} />
      )}
    </li>
  );
}
