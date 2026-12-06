import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { pages, url } from '@/lib/content';

// About, Shipping & returns, Privacy (Contact has its own route, with its form)
export const revalidate = 3600;
export const dynamicParams = false; // a path that was not built is a 404 straight from the prerendered not-found page
const simple = pages.filter((p) => p.slug !== 'contact');
export function generateStaticParams() {
  return simple.map((p) => ({ page: p.slug }));
}

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const p = simple.find((x) => x.slug === page);
  return p ? { title: p.title, description: p.description } : {};
}

export default async function SimplePage({ params }: Props) {
  const { page } = await params;
  const p = simple.find((x) => x.slug === page);
  if (!p) notFound();
  return (
    <div className="wrap">
      <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: p.title }]} />
      <header className="page-head g gs">
        <h1>{p.title}</h1>
      </header>
      <div className="prose" dangerouslySetInnerHTML={{ __html: p.html }} />
    </div>
  );
}
