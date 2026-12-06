import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { SearchPage } from '@/components/SearchPage';
import { base, url } from '@/lib/content';

// A static shell: the results are rendered in the browser from /search-index.json. The skeleton cards have the same
// size as real cards, so nothing moves when the results arrive.
export const revalidate = 3600;
export const metadata: Metadata = { title: 'Search', description: 'Search the Fieldnote shop and journal.' };

export default function Search() {
  return (
    <SearchPage indexUrl={`${base}search-index.json`} searchUrl={url.search}>
      <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: 'Search' }]} />
      <header className="page-head g gs">
        <h1>Search</h1>
      </header>
    </SearchPage>
  );
}
