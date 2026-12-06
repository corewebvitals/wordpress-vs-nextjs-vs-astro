import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { version } from 'next/package.json';
import { CartButton, HeaderShell, MenuButton, SearchToggle } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { MiniCart } from '@/components/MiniCart';
import { Newsletter } from '@/components/Newsletter';
import { Overlay } from '@/components/Overlay';
import { Stylesheets } from '@/components/Stylesheets';
import { LAYOUT_CSS } from '@/lib/css-map';
import { base, categories, site, url } from '@/lib/content';
import './next.css';

// The font pair, self-hosted through next/font and preloaded (Arjen, 2026-12-06: "preload fonts before css to avoid
// FOUT"): React prints font preloads first in <head>, and proxy.ts names them first in the Link header too.
// The fallbacks are the shared CSS's "Inter Fallback" and "Fraunces Fallback" faces (local Arial / Times New Roman,
// per weight, scaled to the real fonts' metrics), the same in all three builds: the swap moves nothing.
const inter = localFont({
  src: './fonts/inter-latin-400-700.woff2',
  weight: '400 700',
  display: 'swap',
  variable: '--font-inter',
  fallback: ['Inter Fallback', 'system-ui', 'sans-serif'],
  adjustFontFallback: false,
  preload: true,
});
// Headings: Fraunces 600
const fraunces = localFont({
  src: './fonts/fraunces-latin-600.woff2',
  weight: '600',
  display: 'swap',
  variable: '--font-fraunces',
  fallback: ['Fraunces Fallback', 'Georgia', 'serif'],
  adjustFontFallback: false,
  preload: true,
});

export const metadata: Metadata = {
  title: { default: `${site.name} – ${site.tagline}`, template: `%s – ${site.name}` },
  description: site.intro,
};

// The same rules the WordPress and Astro builds print (prerender, eager): every internal link is prerendered as early
// as Chrome allows, except the cart, the checkout, search and any URL with a query string (those show the visitor's
// own cart or results and must be fresh). Internal links are plain <a> (no next/link), so a tap activates the
// prerendered page, as in the other two builds.
const rules = {
  prerender: [
    {
      source: 'document',
      where: {
        and: [
          { href_matches: `${base}*` },
          { not: { href_matches: `${base}cart/*` } },
          { not: { href_matches: `${base}checkout/*` } },
          { not: { href_matches: `${base}search/*` } },
          { not: { href_matches: '/*\\?(.+)' } },
        ],
      },
      eagerness: 'eager',
    },
  ],
};
const help = [
  ['Shipping & returns', url.page('shipping-returns')],
  ['Contact', url.page('contact')],
  ['Your cart', url.cart],
  ['Privacy', url.page('privacy')],
];
const about = [
  ['About Fieldnote', url.page('about')],
  ['Journal', url.journal()],
  ['Search', url.search],
  ['Photo credits', url.credits],
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${inter.variable} ${fraunces.variable}`}>
      <head>
        <Stylesheets files={LAYOUT_CSS} />
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: JSON.stringify(rules) }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <div className="topbar">
          <p className="wrap">{site.topbar}</p>
        </div>
        <HeaderShell>
          <div className="wrap fx site-header__inner">
            <MenuButton />
            <a className="logo fx" href={url.home}>
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path fill="currentColor" d="M2 27 12.5 9l6.2 10.4 3.8-5.4L30 27z" />
              </svg>
              Fieldnote
            </a>
            <nav className="main-nav" aria-label="Main">
              <ul className="main-nav__list">
                <li className="main-nav__item main-nav__item--mega">
                  <a className="main-nav__link fx" href={url.shop()}>
                    Shop <Icon name="chevron" />
                  </a>
                  <div className="mega">
                    <div className="wrap g mega__inner">
                      <ul className="mega__list">
                        {categories.map((c) => (
                          <li key={c.slug}>
                            <a className="mega__link" href={url.category(c.slug)}>
                              <strong>{c.name}</strong>
                              <span className="muted sm">{c.description}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                      <div className="mega__aside">
                        <p>Free shipping over €75 and 30 days to change your mind.</p>
                        <a href={url.shop()}>All products</a>
                      </div>
                    </div>
                  </div>
                </li>
                <li className="main-nav__item">
                  <a className="main-nav__link fx" href={url.journal()}>Journal</a>
                </li>
                <li className="main-nav__item">
                  <a className="main-nav__link fx" href={url.page('about')}>About</a>
                </li>
                <li className="main-nav__item">
                  <a className="main-nav__link fx" href={url.page('contact')}>Contact</a>
                </li>
              </ul>
            </nav>
            <form className="header-search" id="header-search" role="search" action={url.search} method="get">
              <div className="header-search__field">
                <label className="sr" htmlFor="header-search-q">Search products and journal</label>
                <input className="input header-search__input" id="header-search-q" type="search" name="q" placeholder="Search products and journal" autoComplete="off" />
                <button className="icon-btn" type="submit">
                  <Icon name="search" />
                  <span className="sr">Search</span>
                </button>
              </div>
            </form>
            <div className="fx header-actions">
              <SearchToggle />
              <a className="icon-btn" href={url.page('contact')}>
                <Icon name="user" />
                <span className="sr">Account and contact</span>
              </a>
              <CartButton href={url.cart} />
            </div>
          </div>
        </HeaderShell>

        <Overlay id="mobile-menu" side="left" which="menu" title="Menu" closeLabel="Close menu">
          <nav className="overlay__body" aria-label="Mobile">
            <ul className="mobile-nav">
              <li>
                <a href={url.shop()}>Shop all products</a>
                <ul className="mobile-nav__sub">
                  {categories.map((c) => (
                    <li key={c.slug}>
                      <a href={url.category(c.slug)}>{c.name}</a>
                    </li>
                  ))}
                </ul>
              </li>
              <li>
                <a href={url.journal()}>Journal</a>
              </li>
              <li>
                <a href={url.page('about')}>About</a>
              </li>
              <li>
                <a href={url.page('contact')}>Contact</a>
              </li>
              <li className="mobile-nav__sep" role="presentation"></li>
              <li>
                <a href={url.page('shipping-returns')}>Shipping &amp; returns</a>
              </li>
              <li>
                <a href={url.cart}>Your cart</a>
              </li>
            </ul>
          </nav>
        </Overlay>

        <MiniCart cartUrl={url.cart} checkoutUrl={url.checkout} />

        <main id="main">{children}</main>

        <footer className="site-footer">
          <div className="wrap g gl site-footer__grid">
            <section>
              <h2>Shop</h2>
              <ul className="g gs">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <a href={url.category(c.slug)}>{c.name}</a>
                  </li>
                ))}
                <li>
                  <a href={url.shop()}>All products</a>
                </li>
              </ul>
            </section>
            <section>
              <h2>Help</h2>
              <ul className="g gs">
                {help.map(([name, href]) => (
                  <li key={href}>
                    <a href={href}>{name}</a>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>Fieldnote</h2>
              <ul className="g gs">
                {about.map(([name, href]) => (
                  <li key={href}>
                    <a href={href}>{name}</a>
                  </li>
                ))}
              </ul>
            </section>
            <section className="footer-col--news">
              <h2>One useful email a month</h2>
              <p>New gear, a short note from the trail. No spam, unsubscribe any time.</p>
              <Newsletter id="footer-email" />
            </section>
          </div>
          <div className="wrap g site-footer__bottom">
            <ul className="fx wr payment-icons" aria-label="Payment methods (demo: nothing is charged)">
              <li>
                <svg viewBox="0 0 46 30" role="img" aria-label="Credit card"><rect x=".5" y=".5" width="45" height="29" rx="4" fill="#2c3430" stroke="#48524c" /><rect x="6" y="9" width="9" height="7" rx="1.5" fill="#d9b44a" /><rect x="6" y="20" width="22" height="2.5" rx="1" fill="#8e9892" /></svg>
              </li>
              <li>
                <svg viewBox="0 0 46 30" role="img" aria-label="Debit card"><rect x=".5" y=".5" width="45" height="29" rx="4" fill="#2c3430" stroke="#48524c" /><circle cx="19" cy="15" r="7" fill="#c9cfca" /><circle cx="27" cy="15" r="7" fill="#8e9892" fillOpacity=".85" /></svg>
              </li>
              <li>
                <svg viewBox="0 0 46 30" role="img" aria-label="Bank transfer"><rect x=".5" y=".5" width="45" height="29" rx="4" fill="#2c3430" stroke="#48524c" /><path d="M23 6 13 11h20L23 6zM15 13h3v8h-3zM21.5 13h3v8h-3zM28 13h3v8h-3zM12 22h22v2H12z" fill="#c9cfca" /></svg>
              </li>
              <li>
                <svg viewBox="0 0 46 30" role="img" aria-label="Mobile wallet"><rect x=".5" y=".5" width="45" height="29" rx="4" fill="#2c3430" stroke="#48524c" /><rect x="18" y="5" width="10" height="20" rx="2" fill="none" stroke="#c9cfca" strokeWidth="1.6" /><circle cx="23" cy="21.5" r="1" fill="#c9cfca" /></svg>
              </li>
              <li>
                <svg viewBox="0 0 46 30" role="img" aria-label="Pay later"><rect x=".5" y=".5" width="45" height="29" rx="4" fill="#2c3430" stroke="#48524c" /><circle cx="23" cy="15" r="8" fill="none" stroke="#c9cfca" strokeWidth="1.6" /><path d="M23 10v5l3.5 2" fill="none" stroke="#c9cfca" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </li>
            </ul>
            <p>© 2026 {site.store.name}. {site.about}</p>
            <p className="built">This copy: Next.js {version.split('.').slice(0, 2).join('.')} (App Router, server components, prerendered + ISR)</p>
            <p>
              The same shop in <a href="/wordpress/">WordPress</a> and <a href="/astro/">Astro</a>. Photos: Unsplash (via Picsum) and Openverse, see the{' '}
              <a href={url.credits}>photo credits</a>.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
