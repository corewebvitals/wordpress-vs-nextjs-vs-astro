import type { Metadata } from 'next';
import { JournalListing } from '@/components/JournalListing';
import { JOURNAL_PER_PAGE, articles, pageCount } from '@/lib/content';

export const revalidate = 3600;
export const metadata: Metadata = { title: 'Journal', description: 'Field notes on skills, gear, planning and weather.' };

export default function Journal() {
  return (
    <JournalListing
      title="Journal"
      intro="Field notes from the trail: skills, gear, planning and weather."
      items={articles.slice(0, JOURNAL_PER_PAGE)}
      pages={pageCount(articles.length, JOURNAL_PER_PAGE)}
    />
  );
}
