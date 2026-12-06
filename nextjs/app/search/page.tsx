import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { SearchPage } from '@/components/SearchPage';
import { url } from '@/lib/content';

// A static shell, the same HTML for every query (no ?q= is read here): the results are rendered in the browser from
// the search API (app/api/search). The skeleton cards have the same size as real cards, so nothing moves when the
// results arrive.
export const revalidate = 3600;
export const metadata: Metadata = { title: 'Search', description: 'Search the Fieldnote shop and journal.' };

export default function Search() {
  return (
    <SearchPage searchUrl={url.search}>
      <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: 'Search' }]} />
      <header className="page-head g gs">
        <h1>Search</h1>
      </header>
    </SearchPage>
  );
}
