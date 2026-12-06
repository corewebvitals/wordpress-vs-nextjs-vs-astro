// The download order on one line: fonts, stylesheets, LCP image, scripts (Arjen, 2026-12-06: "preload fonts before
// css to avoid FOUT"; stylesheets before the LCP image). React prints the <head> of every page as font preloads,
// then image preloads, then stylesheets, then scripts: it always puts the LCP image before the CSS, and for
// prerendered pages Next.js sends none of React's own Link headers. So every HTML response gets one Link header
// naming the fonts and then the page's stylesheets: the browser asks for those before it has parsed <head>, and
// for the LCP image and the scripts after them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import css from '@/lib/css.json';
import { LAYOUT_CSS, SHOP_CSS } from '@/lib/css-map';

const BASE = '/nextjs';
// The font files next/font emitted (and preloads in <head>), from this build's manifest
const fonts: string[] = (() => {
  try {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), '.next/server/next-font-manifest.json'), 'utf8'));
    return [...new Set(Object.values(manifest.app as Record<string, string[]>).flat())];
  } catch {
    return [];
  }
})();
const fontLinks = fonts.map((f) => `<${BASE}/_next/${f}>; rel=preload; as=font; type="font/woff2"; crossorigin`);
const cssLink = (f: string) => `<${BASE}/css/${f}?v=${(css as Record<string, string>)[f]}>; rel=preload; as=style`;
const shopPage = /^\/(?:product\/[^/]+\/|cart\/|checkout\/|contact\/)?$/; // home, product, cart, checkout, contact
const links = (shop: boolean) => [...fontLinks, ...[...LAYOUT_CSS, ...(shop ? SHOP_CSS : [])].map(cssLink)].join(', ');
const LINK = { shop: links(true), plain: links(false) };

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set('Link', shopPage.test(request.nextUrl.pathname) ? LINK.shop : LINK.plain);
  return response;
}

// HTML pages only: not the scripts, images, stylesheets, fonts or the search index
export const config = {
  matcher: ['/((?!_next/|css/|images/|search-index\\.json|icons\\.svg|favicon\\.ico).*)'],
};
