import { A } from './A';
import { Img } from './Img';
import { url, type Product } from '@/lib/content';

export function MiniProduct({ product: p }: { product: Product }) {
  return (
    <li className="mini-product">
      <A className="fx" href={url.product(p.slug)}>
        <Img className="ofc r" file={p.images[0].file} alt="" sizes="56px" />
        <span>
          <strong>{p.name}</strong>
          <span className="price">{p.priceDisplay}</span>
        </span>
      </A>
    </li>
  );
}
