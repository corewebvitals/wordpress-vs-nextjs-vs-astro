import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { SearchPage } from '@/components/SearchPage';
import { url } from '@/lib/content';
import { searchSlow } from '@/lib/search';

// /search/?q=...: the results of the page's own query are rendered here, on the server, so they are in the HTML and
// the first row's images load with it, without waiting for React (the Next.js way: a server component reads the
// query). Later queries, typed on the page, go to the search API and render in the browser. Without a query (and in a
// prerender, which gets its query on activation) the page is the shell with skeleton cards.
export const metadata: Metadata = { title: 'Search', description: 'Search the Fieldnote shop and journal.' };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() || '';
  const initial = q ? { q, ...(await searchSlow(q)) } : null;
  return (
    <SearchPage searchUrl={url.search} initial={initial}>
      <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: 'Search' }]} />
      <header className="page-head g gs">
        <h1>Search</h1>
      </header>
    </SearchPage>
  );
}
