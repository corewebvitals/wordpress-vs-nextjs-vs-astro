import type { Metadata } from 'next';
import { ArchiveList } from '@/components/ArchiveList';
import { articles } from '@/lib/content';

export const revalidate = 3600; // ISR
export const metadata: Metadata = { title: 'All articles' };

export default function Articles() {
  return (
    <section className="archive wrap">
      <h1>All articles</h1>
      <ArchiveList articles={articles} />
    </section>
  );
}
