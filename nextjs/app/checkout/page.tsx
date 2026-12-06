import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CheckoutForm, CheckoutSummary } from '@/components/Checkout';
import { url } from '@/lib/content';
import { Stylesheets } from '@/components/Stylesheets';
import { SHOP_CSS } from '@/lib/css-map';

export const revalidate = 3600;
export const metadata: Metadata = { title: 'Checkout', description: 'Your details and your order.' };

export default function Checkout() {
  return (
    <>
      <Stylesheets files={SHOP_CSS} />
      <div className="wrap">
        <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: 'Cart', href: url.cart }, { name: 'Checkout' }]} />
        <header className="page-head g gs">
          <h1>Checkout</h1>
        </header>
        <div className="split checkout-layout">
          <CheckoutForm shopUrl={url.shop()} />
          <aside className="checkout-summary box pad" aria-label="Your order">
            <h2>Your order</h2>
            <CheckoutSummary shopUrl={url.shop()} />
          </aside>
        </div>
      </div>
    </>
  );
}
