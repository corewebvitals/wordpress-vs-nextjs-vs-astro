import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="wrap">
      <h1>Not here</h1>
      <p>
        <Link href="/articles/">See all articles</Link>.
      </p>
    </section>
  );
}
