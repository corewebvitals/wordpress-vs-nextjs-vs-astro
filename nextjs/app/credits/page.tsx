import { A } from '@/components/A';
import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { credits, url } from '@/lib/content';

export const revalidate = 3600;
export const metadata: Metadata = { title: 'Photo credits', description: 'Who took the photos in this demo shop, and under which license.' };

type Credit = (typeof credits)[number] & { authorUrl?: string | null; source?: string; licenseUrl?: string | null };
const groups: [string, (c: Credit) => boolean][] = [
  ['Product photos', (c) => c.file.startsWith('products/')],
  ['Home page and categories', (c) => c.file === 'home-hero.jpg' || c.file.startsWith('categories/')],
  ['Journal', (c) => !c.file.includes('/') && c.file !== 'home-hero.jpg'],
];
const sourceName = (c: Credit) =>
  ({ flickr: 'Flickr', wikimedia: 'Wikimedia Commons', stocksnap: 'StockSnap', wordpress: 'WordPress Photo Directory' } as Record<string, string>)[c.source ?? ''] ??
  (c.license === 'Unsplash License' ? 'Unsplash' : c.source ?? 'source');

export default function Credits() {
  return (
    <div className="wrap">
      <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: 'Photo credits' }]} />
      <header className="page-head g gs">
        <h1>Photo credits</h1>
        <p>
          Fieldnote is a demo shop, so the product photos are demo photos: openly licensed pictures from Openverse that look like the product, not the product
          itself. The other photos come from Unsplash. Thank you to every photographer below.
        </p>
      </header>
      {groups.map(([name, test]) => (
        <section className="section" key={name}>
          <h2>{name}</h2>
          <ul className="credits g gs sm">
            {(credits as Credit[]).filter(test).map((c) => (
              <li className="box" key={c.file}>
                <strong>{c.usedFor}</strong>: photo by {c.authorUrl ? <A href={c.authorUrl} rel="nofollow">{c.author}</A> : c.author},{' '}
                <A href={c.url} rel="nofollow">{sourceName(c)}</A>,{' '}
                {c.licenseUrl ? <A href={c.licenseUrl} rel="license nofollow">{c.license}</A> : c.license}.
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
