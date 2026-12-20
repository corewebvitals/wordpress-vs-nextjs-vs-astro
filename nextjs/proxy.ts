// The download order on one line: fonts, stylesheets, LCP image, scripts (Arjen, 2026-12-06: "preload fonts before
// css to avoid FOUT"; stylesheets before the LCP image). React prints the <head> of every page as font preloads,
// then image preloads, then stylesheets, then scripts: it always puts the LCP image before the CSS, and for
// prerendered pages Next.js sends none of React's own Link headers. So every HTML response gets one Link header
// naming the fonts and then the page's stylesheets: the browser asks for those before it has parsed <head>, and
// for the LCP image and the scripts after them.
import { NextResponse, type NextRequest } from 'next/server';
import css from '@/lib/css.json';
import { LAYOUT_CSS, SHOP_CSS } from '@/lib/css-map';

const BASE = '/nextjs';
// The font files the layout preloads (public/fonts/, with their content hash)
const fonts = Object.keys(css).filter((f) => f.endsWith('.woff2'));
const fontLinks = fonts.map(
  (f) => `<${BASE}/fonts/${f}?v=${(css as Record<string, string>)[f]}>; rel=preload; as=font; type="font/woff2"; crossorigin`,
);
const cssLink = (f: string) => `<${BASE}/css/${f}?v=${(css as Record<string, string>)[f]}>; rel=preload; as=style`;
const shopPage = /^\/(?:product\/[^/]+\/|cart\/|checkout\/|contact\/)?$/; // home, product, cart, checkout, contact
const links = (shop: boolean) => [...fontLinks, ...[...LAYOUT_CSS, ...(shop ? SHOP_CSS : [])].map(cssLink)].join(', ');
const LINK = { shop: links(true), plain: links(false) };

export function proxy(request: NextRequest) {
  // trailingSlash: true without Next's own redirect (next.config skipTrailingSlashRedirect): the same 308, here. From
  // the raw URL: nextUrl calls /nextjs and /nextjs/ both "/" and formats its own slash.
  const raw = new URL(request.url);
  if (!raw.pathname.endsWith('/') && !/\.[^/]*$/.test(raw.pathname)) {
    raw.pathname += '/';
    return NextResponse.redirect(raw, 308);
  }
  const response = NextResponse.next();
  // A router request for a page's RSC payload (a next/link prefetch or navigation) is not a document: no Link header
  if (request.headers.has('rsc')) return response;
  const { pathname } = request.nextUrl;
  const link = shopPage.test(pathname) ? LINK.shop : LINK.plain;
  response.headers.set('Link', link);
  return response;
}

// Pages only (their Link header and their trailing-slash redirect): not the scripts, images, stylesheets, fonts or the
// search API
export const config = {
  matcher: ['/', '/((?!_next/|api/|css/|fonts/|images/|icons\\.svg|favicon\\.ico).*)'],
};
