'use client';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Card } from './Card';
import { CATEGORIES, type Article } from '@/lib/content';

// React's version of "update what the visitor sees first, then yield":
// the pressed button and the typed letter are urgent state; the list renders
// from deferred copies, in an interruptible background render.
export function ArchiveList({ articles }: { articles: Article[] }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const deferredCategory = useDeferredValue(category);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    const fromHash = location.hash.slice(1);
    if (CATEGORIES.some(([slug]) => slug === fromHash)) setCategory(fromHash);
  }, []);

  useEffect(() => {
    history.replaceState(null, '', deferredCategory === 'all' ? location.pathname : `#${deferredCategory}`);
  }, [deferredCategory]);

  const text = useMemo(
    () => articles.map((a) => `${a.category} ${a.title} ${a.excerpt} ${a.dateDisplay}`.toLowerCase()),
    [articles],
  );
  const q = deferredQuery.trim().toLowerCase();
  const visible = articles.map(
    (a, i) => (deferredCategory === 'all' || a.categorySlug === deferredCategory) && (!q || text[i].includes(q)),
  );
  const shown = visible.filter(Boolean).length;

  return (
    <>
      <div className="filters" role="group" aria-label="Filter articles">
        {[['all', 'All'] as const, ...CATEGORIES].map(([slug, name]) => (
          <button key={slug} type="button" data-filter={slug} aria-pressed={category === slug} onClick={() => setCategory(slug)}>
            {name}
          </button>
        ))}
        <label className="search">
          <span className="visually-hidden">Search articles</span>
          <input type="search" placeholder="Search articles" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      <p className="count" role="status">
        {shown} {shown === 1 ? 'article' : 'articles'}
      </p>
      <ul className="cards">
        {articles.map((a, i) => (
          <Card key={a.slug} article={a} hidden={!visible[i]} priority={i === 0} />
        ))}
      </ul>
      <p className="empty" hidden={shown > 0}>
        No articles match.
      </p>
    </>
  );
}
