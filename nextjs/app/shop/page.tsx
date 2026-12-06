import type { Metadata } from 'next';
import { ShopListing } from '@/components/ShopListing';
import { SHOP_PER_PAGE, pageCount, products } from '@/lib/content';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: 'Shop',
  description: 'Every product in the Fieldnote shop: footwear, backpacks, jackets, camping, navigation and accessories.',
};

export default function Shop() {
  const items = products.slice(0, SHOP_PER_PAGE);
  return (
    <ShopListing
      title="Shop"
      intro="Everything we sell, from boots to binoculars. Free shipping over €75, and 30 days to send it back."
      items={items}
      total={products.length}
      first={1}
      page={1}
      pages={pageCount(products.length, SHOP_PER_PAGE)}
    />
  );
}
