import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShopListing } from '@/components/ShopListing';
import { SHOP_PER_PAGE, pageCount, products } from '@/lib/content';

export const revalidate = 3600;
export const dynamicParams = false; // a path that was not built is a 404 straight from the prerendered not-found page
const pages = pageCount(products.length, SHOP_PER_PAGE);
export function generateStaticParams() {
  return Array.from({ length: pages - 1 }, (_, i) => ({ page: String(i + 2) }));
}

type Props = { params: Promise<{ page: string }> };
const valid = (page: string) => /^\d+$/.test(page) && Number(page) >= 2 && Number(page) <= pages;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  return valid(page) ? { title: `Shop – page ${page}`, description: `Page ${page} of ${pages} of the Fieldnote shop.` } : {};
}

export default async function ShopPage({ params }: Props) {
  const { page } = await params;
  if (!valid(page)) notFound();
  const n = Number(page);
  const start = (n - 1) * SHOP_PER_PAGE;
  return (
    <ShopListing
      title="Shop"
      intro="Everything we sell, from boots to binoculars. Free shipping over €75, and 30 days to send it back."
      items={products.slice(start, start + SHOP_PER_PAGE)}
      total={products.length}
      first={start + 1}
      page={n}
      pages={pages}
    />
  );
}
