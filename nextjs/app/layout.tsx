import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import { MenuToggle } from '@/components/MenuToggle';
import { CATEGORIES, site } from '@/lib/content';
import { version } from 'next/package.json';
import './site.css';
import './next.css';

// Self-hosted, with an Arial fallback scaled to Inter's metrics: no layout shift on swap. Not preloaded (the same in
// all three builds): React puts font preloads before the LCP image's preload, and on one slow line the server sends
// in that order; and even after it, a preloaded font shares the line with the LCP image. Found through the CSS, it
// comes after the LCP image.
const inter = localFont({
  src: './fonts/inter-latin-var.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-inter',
  adjustFontFallback: 'Arial',
  preload: false,
});

export const metadata: Metadata = {
  title: { default: `${site.name} – ${site.tagline}`, template: `%s – ${site.name}` },
  description: site.intro,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={inter.variable}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <div className="wrap header-inner">
            <Link className="logo" href="/">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path fill="currentColor" d="M2 27 12.5 9l6.2 10.4 3.8-5.4L30 27z" />
              </svg>
              Fieldnote
            </Link>
            <MenuToggle />
            <nav id="site-nav" className="site-nav" aria-label="Main">
              <ul>
                <li>
                  <Link href="/articles/">All articles</Link>
                </li>
                {CATEGORIES.map(([slug, name]) => (
                  <li key={slug}>
                    <Link href={`/articles/#${slug}`}>{name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <p>{site.about}</p>
            <p className="built">This copy: Next.js {version.split('.').slice(0, 2).join('.')} (App Router, prerendered + ISR)</p>
            <p>
              The same site in <a href="/wordpress/">WordPress</a> and <a href="/astro/">Astro</a>. Photos from Unsplash,
              credited under each article.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
