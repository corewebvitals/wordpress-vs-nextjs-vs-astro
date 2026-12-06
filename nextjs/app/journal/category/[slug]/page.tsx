import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JournalListing } from '@/components/JournalListing';
import { JOURNAL_CATEGORIES, articles } from '@/lib/content';

export const revalidate = 3600;
export const dynamicParams = false; // a path that was not built is a 404 straight from the prerendered not-found page
export function generateStaticParams() {
  return JOURNAL_CATEGORIES.map((c) => ({ slug: c.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = JOURNAL_CATEGORIES.find((x) => x.slug === slug);
  return c ? { title: c.name, description: c.description } : {};
}

export default async function JournalCategory({ params }: Props) {
  const { slug } = await params;
  const category = JOURNAL_CATEGORIES.find((x) => x.slug === slug);
  if (!category) notFound();
  return (
    <JournalListing
      title={category.name}
      intro={category.description}
      items={articles.filter((a) => a.categorySlug === category.slug)}
      category={category.slug}
    />
  );
}
