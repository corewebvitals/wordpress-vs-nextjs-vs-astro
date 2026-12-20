import { A } from './A';
export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav className="breadcrumbs muted sm" aria-label="Breadcrumb">
      <ol className="fx wr">
        {items.map((item) => (
          <li key={item.name}>{item.href ? <A href={item.href}>{item.name}</A> : <span aria-current="page">{item.name}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}
