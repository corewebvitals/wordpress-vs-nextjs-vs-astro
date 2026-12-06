import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShopListing } from '@/components/ShopListing';
import { categories, inCategory } from '@/lib/content';

export const revalidate = 3600;
export const dynamicParams = false; // a path that was not built is a 404 straight from the prerendered not-found page
export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = categories.find((x) => x.slug === slug);
  return c ? { title: c.name, description: c.description } : {};
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = categories.find((x) => x.slug === slug);
  if (!category) notFound();
  const items = inCategory(category.slug);
  return (
    <ShopListing title={category.name} intro={category.description} items={items} total={items.length} first={1} category={category.slug} />
  );
}
