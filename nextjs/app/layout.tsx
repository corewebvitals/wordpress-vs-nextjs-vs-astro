import { A } from '@/components/A';
import type { Metadata } from 'next';
import { preload } from 'react-dom';
import { version } from 'next/package.json';
import { CartButton, HeaderSearch, HeaderShell, MenuButton, SearchToggle } from '@/components/Header';
import { Icon, Logo, PaymentIcons } from '@/components/Icon';
import { MiniCart } from '@/components/MiniCart';
import { Newsletter } from '@/components/Newsletter';
import { Overlay } from '@/components/Overlay';
import { Stylesheets, fontHref } from '@/components/Stylesheets';
import { LAYOUT_CSS } from '@/lib/css-map';
import { categories, site, url } from '@/lib/content';

// The font pair, as in the WordPress build (Arjen, 2026-12-20: we load the fonts ourselves, not through next/font):
// our own files from public/fonts/ (?v= content hash, cached for a year), our own @font-face rules with
// font-display: swap, and a preload per file, which React prints first in <head> (Arjen, 2026-12-06: "preload fonts
// before css to avoid FOUT"); proxy.ts names them first in the Link header too. The fallbacks are the shared CSS's
// "Inter Fallback" and "Fraunces Fallback" faces (local Arial / Times New Roman, per weight, scaled to the real fonts'
// metrics), the same in all three builds: the swap moves nothing. site.css already names Inter and Fraunces.
const FONTS = [
  ['Inter', 'inter-latin-400-700.woff2', '400 700'],
  ['Fraunces', 'fraunces-latin-600.woff2', '600'], // headings
];
const fontFaces = FONTS.map(
  ([family, file, weight]) =>
    `@font-face{font-family:${family};src:url(${fontHref(file)}) format("woff2");font-weight:${weight};font-style:normal;font-display:swap}`,
).join('');

export const metadata: Metadata = {
  title: { default: `${site.name} – ${site.tagline}`, template: `%s – ${site.name}` },
  description: site.intro,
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
  for (const [, file] of FONTS) preload(fontHref(file), { as: 'font', type: 'font/woff2', crossOrigin: '' });
  return (
    <html lang="en-US">
      <head>
        <style dangerouslySetInnerHTML={{ __html: fontFaces }} />
        <Stylesheets files={LAYOUT_CSS} />
      </head>
      <body>
        <A className="skip" href="#main">Skip to content</A>
        <div className="topbar">
          <p className="wrap">{site.topbar}</p>
        </div>
        <HeaderShell>
          <div className="wrap fx site-header__inner">
            <MenuButton />
            <A className="logo fx" href={url.home}>
              <Logo />
              Fieldnote
            </A>
            <nav className="main-nav" aria-label="Main">
              <ul className="main-nav__list">
                <li className="main-nav__item main-nav__item--mega">
                  <A className="main-nav__link fx" href={url.shop()}>
                    Shop <Icon name="chevron" />
                  </A>
                  <div className="mega">
                    <div className="wrap g mega__inner">
                      <ul className="mega__list">
                        {categories.map((c) => (
                          <li key={c.slug}>
                            <A className="mega__link" href={url.category(c.slug)}>
                              <strong>{c.name}</strong>
                              <span className="muted sm">{c.description}</span>
                            </A>
                          </li>
                        ))}
                      </ul>
                      <div className="mega__aside">
                        <p>Free shipping over €75 and 30 days to change your mind.</p>
                        <A href={url.shop()}>All products</A>
                      </div>
                    </div>
                  </div>
                </li>
                <li className="main-nav__item">
                  <A className="main-nav__link fx" href={url.journal()}>Journal</A>
                </li>
                <li className="main-nav__item">
                  <A className="main-nav__link fx" href={url.page('about')}>About</A>
                </li>
                <li className="main-nav__item">
                  <A className="main-nav__link fx" href={url.page('contact')}>Contact</A>
                </li>
              </ul>
            </nav>
            <HeaderSearch action={url.search}>
              <div className="header-search__field">
                <label className="sr" htmlFor="header-search-q">Search products and journal</label>
                <input className="input header-search__input" id="header-search-q" type="search" name="q" placeholder="Search products and journal" autoComplete="off" />
                <button className="icon-btn" type="submit">
                  <Icon name="search" />
                  <span className="sr">Search</span>
                </button>
              </div>
            </HeaderSearch>
            <div className="fx header-actions">
              <SearchToggle />
              <A className="icon-btn" href={url.page('contact')}>
                <Icon name="user" />
                <span className="sr">Account and contact</span>
              </A>
              <CartButton href={url.cart} />
            </div>
          </div>
        </HeaderShell>

        <Overlay id="mobile-menu" side="left" which="menu" title="Menu" closeLabel="Close menu">
          <nav className="overlay__body" aria-label="Mobile">
            <ul className="mobile-nav">
              <li>
                <A href={url.shop()}>Shop all products</A>
                <ul className="mobile-nav__sub">
                  {categories.map((c) => (
                    <li key={c.slug}>
                      <A href={url.category(c.slug)}>{c.name}</A>
                    </li>
                  ))}
                </ul>
              </li>
              <li>
                <A href={url.journal()}>Journal</A>
              </li>
              <li>
                <A href={url.page('about')}>About</A>
              </li>
              <li>
                <A href={url.page('contact')}>Contact</A>
              </li>
              <li className="mobile-nav__sep" role="presentation"></li>
              <li>
                <A href={url.page('shipping-returns')}>Shipping &amp; returns</A>
              </li>
              <li>
                <A href={url.cart}>Your cart</A>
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
                    <A href={url.category(c.slug)}>{c.name}</A>
                  </li>
                ))}
                <li>
                  <A href={url.shop()}>All products</A>
                </li>
              </ul>
            </section>
            <section>
              <h2>Help</h2>
              <ul className="g gs">
                {help.map(([name, href]) => (
                  <li key={href}>
                    <A href={href}>{name}</A>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>Fieldnote</h2>
              <ul className="g gs">
                {about.map(([name, href]) => (
                  <li key={href}>
                    <A href={href}>{name}</A>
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
              <PaymentIcons />
            </ul>
            <p>© 2026 {site.store.name}. {site.about}</p>
            <p className="built">This copy: Next.js {version.split('.').slice(0, 2).join('.')} (App Router, server components, prerendered + ISR)</p>
            <p>
              The same shop in <A href="/wordpress/">WordPress</A> and <A href="/astro/">Astro</A>. Photos: Unsplash (via Picsum) and Openverse, see the{' '}
              <A href={url.credits}>photo credits</A>.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
