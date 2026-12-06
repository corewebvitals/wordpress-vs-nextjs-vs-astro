import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JournalListing } from '@/components/JournalListing';
import { JOURNAL_PER_PAGE, articles, pageCount } from '@/lib/content';

export const revalidate = 3600;
export const dynamicParams = false; // a path that was not built is a 404 straight from the prerendered not-found page
const pages = pageCount(articles.length, JOURNAL_PER_PAGE);
export function generateStaticParams() {
  return Array.from({ length: pages - 1 }, (_, i) => ({ page: String(i + 2) }));
}

type Props = { params: Promise<{ page: string }> };
const valid = (page: string) => /^\d+$/.test(page) && Number(page) >= 2 && Number(page) <= pages;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  return valid(page) ? { title: `Journal – page ${page}`, description: `Page ${page} of ${pages} of the Fieldnote journal.` } : {};
}

export default async function JournalPage({ params }: Props) {
  const { page } = await params;
  if (!valid(page)) notFound();
  const n = Number(page);
  return (
    <JournalListing
      title="Journal"
      intro="Field notes from the trail: skills, gear, planning and weather."
      items={articles.slice((n - 1) * JOURNAL_PER_PAGE, n * JOURNAL_PER_PAGE)}
      page={n}
      pages={pages}
    />
  );
}
