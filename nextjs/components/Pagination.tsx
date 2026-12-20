import { A } from './A';
export function Pagination({ current, total, href, label = 'Pages' }: { current: number; total: number; href: (page: number) => string; label?: string }) {
  if (total < 2) return null;
  const pages = Array.from({ length: total }, (_, i) => i + 1);
  return (
    <nav className="pagination" aria-label={label}>
      <ul className="fx wr">
        {current > 1 && (
          <li>
            <A href={href(current - 1)} rel="prev">Previous</A>
          </li>
        )}
        {pages.map((n) => (
          <li key={n}>{n === current ? <span aria-current="page">{n}</span> : <A href={href(n)}>{n}</A>}</li>
        ))}
        {current < total && (
          <li>
            <A href={href(current + 1)} rel="next">Next</A>
          </li>
        )}
      </ul>
    </nav>
  );
}
