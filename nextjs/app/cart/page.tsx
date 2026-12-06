import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CartPage } from '@/components/CartPage';
import { url } from '@/lib/content';
import { Stylesheets } from '@/components/Stylesheets';
import { SHOP_CSS } from '@/lib/css-map';

export const revalidate = 3600;
export const metadata: Metadata = { title: 'Cart', description: 'The products in your cart.' };

export default function Cart() {
  return (
    <>
      <Stylesheets files={SHOP_CSS} />
      <div className="wrap">
        <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: 'Cart' }]} />
        <header className="page-head g gs">
          <h1>Your cart</h1>
        </header>
        {/* Rendered in the browser from the visitor's cart; the box keeps its height meanwhile. */}
        <CartPage shopUrl={url.shop()} checkoutUrl={url.checkout} />
      </div>
    </>
  );
}
