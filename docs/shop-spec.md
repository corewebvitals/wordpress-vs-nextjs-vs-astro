# Fieldnote Outdoor: the shop rebuild (spec)

Arjen, 2026-12-06: the magazine was far too minimal for the comparison to hold. Make it a proper site: an outdoor
shop with a blog (journal) and a contact page; real header, footer, sidebar, menu and shop functionality. Payment
does not need to work; the cart must. WordPress: WooCommerce, cart over AJAX (its pages come from the full-page
cache). Next.js and Astro: client-side cart. No layout shift anywhere (CLS 0).

The point of the experiment stays the same: the same site, built right, three times. Same URLs, same HTML structure,
same CSS, same images, same behaviour. Differences only where the framework itself does it differently.

## Brand and content

- **Fieldnote**: an (invented) outdoor shop with a journal. Keep the logo, colours and Inter from the magazine
  (`shared/css/site.css` tokens), but this is now a shop: denser, more like a real outdoor retailer.
- **Catalog** `content/catalog.json` (source of truth for all three builds; generated once by
  `content/build.mjs`, like `articles.json`):
  - 6 categories: Footwear, Backpacks, Jackets, Camping, Navigation, Accessories (slug, name, short description,
    one category image).
  - 36 products, 6 per category. Per product: `id`, `slug`, `sku`, `name`, `category`, `price` (integer cents, EUR),
    optional `regularPrice` (sale), `short` (one sentence), `html` (description, 2-4 short paragraphs, invented,
    honest, no real brands), `specs` (array of [label, value]: weight, material, ...), optional `sizes`
    (footwear EU 38-46, jackets XS-XXL), `stock` ("instock" for all but two "outofstock"), `featured` (8 products),
    `images` (2-3 per product).
  - Product names invented ("Ridgeline Mid GTX boot" style, no real brand or trademark names).
- **Journal**: the 12 existing articles (`content/articles/*.md`) become the blog. Each article gets 2-3
  `relatedProducts` (slugs) shown as "Gear from this article".
- **Pages**: Contact (address, opening hours, phone, email, a contact form, an embedded static map image is NOT
  needed: a simple store-info block), About, Shipping & returns, Privacy. Short invented text.
- **Images**: same files in all three builds; each build makes its responsive sizes its own way (WordPress image
  sizes, `next/image`, `astro:assets`), AVIF where the build already did that.
  - **Product photos are obvious demo photos** (Arjen, 2026-12-06): photos that clearly show the product (a boot, a
    backpack, a jacket, a tent, a compass, a head torch), not landscapes. Source: the Openverse API
    (`https://api.openverse.org/v1/images/?q=...&license=cc0,pdm,by`, public, no key, plain User-Agent, no personal
    data). Cropped once to a square (1200x1200, or the largest square available, at least 800) into
    `content/originals/` with a credit JSON (creator, creator URL, landing URL, license + version + URL, title,
    source). 1-3 per product; never the same photo twice within a category. CC BY needs attribution: a credit line
    under each product's gallery, and all of them on a `/credits/` page linked from the footer.
  - Category tiles, the home hero and the journal: Picsum landscapes (Unsplash License, credited), as before.

## URLs (identical under /wordpress/, /nextjs/, /astro/; WooCommerce defaults)

| Page | URL |
|---|---|
| Home | `/` |
| Shop, all products, 12 per page | `/shop/`, `/shop/page/2/` ... |
| Category | `/product-category/<slug>/` |
| Product | `/product/<slug>/` |
| Cart | `/cart/` |
| Checkout | `/checkout/` |
| Journal (blog) index, 9 per page | `/journal/`, `/journal/page/2/` |
| Journal category | `/journal/category/<slug>/` |
| Journal post | `/journal/<slug>/` |
| Contact, About, Shipping & returns, Privacy | `/contact/`, `/about/`, `/shipping-returns/`, `/privacy/` |
| Search (client-side) | `/search/?q=...` |
| Photo credits | `/credits/` |
| 404 | any other |

## Layout

- **Top bar**: one line, "Free shipping over €75 · 30-day returns".
- **Header**: logo; main nav (Shop with a dropdown / mega menu of the 6 categories, Journal, About, Contact);
  search (a field in the header on desktop; on mobile an icon that opens a search bar as an overlay, no shift;
  submits to `/search/?q=`); account icon (links to `/contact/`, no accounts); cart button with item count badge. Mobile: hamburger opens an
  off-canvas menu; the cart button stays visible. The count badge has a fixed size (empty = hidden with
  `visibility`, never `display` toggling that moves things).
- **Footer**: 4 columns (Shop categories, Help: shipping/returns/contact, About links, newsletter form), payment
  icons (inline SVG), copyright, and the line saying which framework built this copy (as now).
- **Sidebar**: on shop and category pages (category list with counts, price ranges as links are NOT needed, a
  "featured" block); on journal index and posts (categories, recent posts, one featured product card). On mobile the
  sidebar goes under the content.
- **Breadcrumbs** on shop, category, product, journal post.

## Pages

- **Home**: hero (full-width photo, headline, 2 buttons: the LCP element), the 6 categories as tiles, "Featured"
  product grid (8), a USP strip (shipping, returns, advice), 3 latest journal posts, newsletter block.
- **Shop / category**: heading + intro, result count, product grid (card: image, name, price/sale price, sale badge,
  out-of-stock label, "Add to cart" button for simple in-stock products, "Choose size" link for products with sizes),
  pagination.
- **Product**: breadcrumbs, gallery (main image = LCP, thumbnails switch it without shift), name, price, short text,
  size select (when `sizes`), quantity, Add to cart, stock line, description, specs table, related products (4 from
  the same category).
- **Cart**: line items (image, name, size, unit price, quantity stepper, remove), subtotal, shipping (free over €75,
  else €4.95), total, "Proceed to checkout". Empty state with a link to the shop. Rendered client-side; the
  container reserves its height so the footer does not jump (CLS 0).
- **Checkout**: billing/shipping form (name, email, address, postcode, city, country), order summary from the cart,
  payment section that says this is a demo. "Place order" validates the form and shows a demo confirmation
  (no order, no payment) and empties the cart.
- **Journal index / category**: post cards + sidebar, pagination. **Post**: as now, plus sidebar and "Gear from this
  article".
- **Contact**: store info + form (name, email, message). The form validates and shows a thank-you in place; it sends
  nothing (no mail server in this test).

- **Search** (Arjen, 2026-12-06; server rendering 2026-12-07): `/search/?q=` comes with that query's results rendered
  on the server in every build (WordPress `page-search.php`, with the page cache skipping `?q=`; Next.js a server
  component in `app/search/page.tsx`; Astro an on-demand route of its Node adapter, `src/pages/search.astro`):
  products first (name, category, short text, SKU), then journal posts (title, excerpt), with an empty state and a
  no-results state. The field on the page updates the results as you type (debounced, INP stays good): a typed query
  goes to the build's search API and renders in the browser (`shared/site.js`; Next.js `components/SearchPage.tsx`,
  which gives each query its own list so a card that is in both answers isn't moved).
  **One server query per search** (Arjen, 2026-12-06: a cached search index in the browser doesn't generalise to a
  real catalogue): WordPress a REST route with a real database query (`/wp-json/fieldnote/v1/search`, ~34 ms);
  Next.js a route handler (`/nextjs/api/search`) and Astro an on-demand route (`astro/src/pages/api/search.ts`,
  `/astro/api/search/`) that rank the catalogue and wait an artificial delay "that most resembles a real query" (31 ms
  + ranking = the WordPress route's time). The same ranking rules and result shape in all three (`shared/site.js`,
  SEARCH API). Server rendering pays here only because the search answers in tens of milliseconds; with a slower
  search, render the results in the browser. The empty `/search/` is one shell for every query
  (`No-Vary-Search: params=("q")`, `Cache-Control: no-store`); focusing the header search prerenders it; the first
  two result images get `fetchpriority="high"`.

## Cart (the part that must work)

- **Add to cart** from product cards and product pages; the header count updates at once and a mini-cart drawer
  slides in (overlay, no shift) with the items and a link to the cart.
- **WordPress**: WooCommerce's own cart through the **Store API** (`/wp-json/wc/store/v1/cart`, `cart/add-item`,
  `cart/update-item`, `cart/remove-item`) from the theme's vanilla JS. Pages are served from the full-page cache, so
  nothing personal is in the HTML: use the `Cart-Token` header (returned by the Store API, kept in localStorage) so
  no nonce is needed in cached HTML. The header count comes from localStorage on load (no request on every page);
  the Store API is called on add, on opening the drawer, and on the cart and checkout pages. No cart fragments, no
  WooCommerce front-end scripts or styles (dequeue everything WooCommerce adds to the front end; the theme does its
  own front end, see the "plugin = cache only" rule below). Cart and checkout are WooCommerce's pages but rendered by
  the theme's own templates + JS, not the cart/checkout blocks.
- **Next.js**: client components (a cart context, persisted to localStorage), product data from the catalog.
- **Astro**: vanilla JS, localStorage, no framework runtime.
- Prices in the cart come from the catalog data embedded in the page (data attributes / JSON), never typed by the
  user.
- Pages may be prerendered by the speculation rules before the user arrives: the cart page and header count must
  (re)read the cart on activation (`document.prerendering` / `prerenderingchange`) and on `pageshow` with
  `persisted` (bfcache).

## Performance rules (what we learned in round one; keep them)

- Head order, the same in all three (Arjen, 2026-12-06: "preload fonts before css to avoid FOUT", "css external
  css file and js deferred"): `<meta charset>`, `<meta viewport>`, then
  1. the two font preloads, `<link rel="preload" as="font" type="font/woff2" crossorigin>` for Inter and Fraunces,
     with their `@font-face` rules (Astro prints each preload next to its small inline `<style>`; that is fine);
  2. the stylesheet(s): `shared/css/site.css`, then `shared/css/shop.css` on the pages that need it (table below),
     external `<link rel="stylesheet">`, never inlined, never merged;
  3. the LCP image preload (hero, product main image, post image, first product row where it is the LCP) with
     `fetchpriority="high"`; everything below the fold `loading="lazy"`;
  4. title, description, speculation rules (not in Next.js, see below); the script is external and deferred (end of
  `<body>` or `defer`).
  Next.js: its CSS as external files too; the fonts as its own files with its own `@font-face` and a preload each,
  as in WordPress, not through `next/font` (Arjen, 2026-12-20).
- Every image has width/height (or aspect-ratio) so nothing shifts; product cards fixed aspect ratio.
- JavaScript: WordPress and Astro one external vanilla script (`shared/site.js`), loaded deferred (`defer`, or
  `type="module"`, which is deferred by nature), never inlined; break long work into tasks with `scheduler.yield`
  where it matters. Next.js: its own deferred chunks; server components by default, client components only
  where needed (cart, add-to-cart, menu, gallery, forms). ISR as before.
- WordPress: the Core Web Vitals plugin does the page cache and the speculation rules only. The cache must not
  store cart/checkout responses that contain personal data; with the AJAX cart the HTML is the same for everyone,
  so cart and checkout pages can be cached too. Store API responses are never cached.
- Speculation rules as before (prerender, eager) but excluding `/cart/`, `/checkout/`, `/search/` and any URL with `?`,
  in WordPress and Astro. Next.js uses `next/link` for every link inside the shop instead: client-side navigation,
  measured as a soft navigation (Arjen, 2026-12-20).

## CSS and fonts (Arjen, 2026-12-06)

### Two stylesheets

"Max stylesheet file is 15kB per file", "smaller stylesheets can be combined", "there is a lot of overhead in 2 kB
files on slow 4G". So: as few files as possible, each at most 15 kB, every page loads one or two.

| File | Source | Minified | Gzip | Holds |
|---|---|---|---|---|
| `shared/css/site.css` | 18.9 kB | **14.0 kB** (14,029 B) | 4.2 kB | tokens, fallback faces, elements, helpers, buttons, fields, page structure, footer, header with search, mega menu, overlays, line item, product and post cards, price, badge, skeleton, shop/journal layout, sidebar, pagination, search page, post, contact details, credits |
| `shared/css/shop.css` | 6.2 kB | **5.1 kB** (5,098 B) | 1.8 kB | form fields and grid, fieldsets, note, quantity stepper, product page, cart and checkout, home |

| Page type | Loads |
|---|---|
| home | site.css + shop.css |
| shop, shop page 2+, product category | site.css |
| product | site.css + shop.css |
| cart, checkout | site.css + shop.css |
| journal index, journal page 2+, journal category | site.css |
| post | site.css |
| search | site.css |
| contact | site.css + shop.css |
| about, shipping, privacy, credits | site.css |
| 404 | site.css |

Why this split, by size: everything together is 19.1 kB minified, over the 15 kB ceiling, so one file is not
possible. What every page needs (tokens, elements, helpers, header, overlays, footer: 10.1 kB) plus the cards,
listings and content that eleven of the fifteen page types use (3.9 kB) is site.css at 14.0 kB. The rest (5.1 kB) is
only used by home, product, cart, checkout and contact, and goes in one file. shop.css is under the ~6-8 kB floor:
it could only grow by moving the cards and listings out of site.css, which would add a second request to the shop,
category, search and post pages for nothing. Fewer requests won over the floor. A third file is not needed. Check
the sizes with `node shared/css/minify.mjs`, which writes the minified copies to `shared/css/min/` and fails if a
file is over 15 kB.

How each build keeps them as two separate files:
- **Astro** imports each file with `?url` (`import siteCss from '../styles/css/site.css?url'`): Vite emits it as its
  own minified, content-hashed asset and never merges it; `Base.astro` prints the `<link>`s by hand right after the
  font preloads (Astro would put its own link last). `inlineStylesheets: 'never'`.
- **WordPress**: `wp_enqueue_style` both files from `shared/css/min/` (version = file hash), site first, shop
  as a dependency of nothing else, only on the pages in the table; print them before the LCP preload.
- **Next.js**: import `site.css` in the root layout and `shop.css` in the layouts or pages of the shop page types;
  check the build keeps them as two files.

`shared/site.css` is a generated concatenation of the two, kept only because the first copy scripts of the
WordPress and Next.js ports still read it. Nothing links it; delete it once the ports load `shared/css/`.

### Method: style once, inherit, helpers in the HTML

"Usually the problem is that you add too much to each element" (Arjen). For every element the cheapest way wins,
in this order: nothing (inherited), an element rule in site.css, a layout primitive on the parent (gap instead of
margins), a helper class, and only then a component rule with what is unique to it.

Helpers (top of `shared/css/site.css`):

| Class | Does |
|---|---|
| `.wrap` | container: max 1240 px, centred, 20 px side padding |
| `.sr` | screen-reader only |
| `.g` | grid, gap 16; `.gs` gap 8, `.gl` gap 32 |
| `.fx` | flex row, centred, gap 8; `.sb` space-between, `.wr` wrap |
| (children of `.g`/`.fx`) | lose their margins: spacing comes from the gap |
| `.box` | white surface, 1 px line, radius 10 |
| `.pad` | padding 20 |
| `.r` | small radius (6) |
| `.ofc` | image fills its box: width/height 100%, `object-fit: cover` |
| `.ar1` / `.ar32` | aspect ratio 1:1 / 3:2 |
| `.muted` | grey text |
| `.sm` | 13 px text |
| `.up` | small uppercase label (12 px, bold, tracked) |
| `.accent` | green text |
| `.link-btn` | a button that looks like a link |
| `.split` | two columns from 900 px (`--main`, default `1fr`; `--side`, default 360 px), stacked below |
| `.item` | line item: picture (`--s`), name and details, then an action or price |

Element rules carry the rest: links inherit their colour and have no underline, except a link without a class
inside running text (`p`, `dd`, `.prose li`, `.credits li`); a list with a class has no bullets or indent; h1-h3
are Fraunces 600; `img` is a block; form controls inherit the font.

Shared patterns:
- **Card**: `.box` + an image with `.ofc` and `.ar1`/`.ar32`. Product card, post card, category tile and the
  featured cards are the same build; the product card reserves the height of its category line, two-line name
  and price so a skeleton card has the same size.
- **Line item** `.item`: the mini cart (`--s: 64px`), the cart page (`88px`) and the checkout summary (`56px`).
- **Surface** `.box` (+ `.pad`): widgets, buy form, totals, checkout summary, store info, cart lines, empty states.
- **Field** `.field.g` inside `.g.form-grid`: label, control (`.input`, `.select`, `.textarea`), `.field__error`.
- **Price** `.price` (with `del`/`ins` for a sale) and **badge** `.badge` (`.badge--sale`): one each.

| Component | How it is styled | Own rule lines |
|---|---|---|
| Body text, links in text, lists, images, headings | inherited + element rules | 0 |
| Breadcrumbs | `.muted.sm` + `ol.fx.wr` | 4 |
| Page head, post header | `.g.gs` | 2 each |
| Section head (title + link) | `.fx.sb` | 2 |
| Top bar | element + `p.wrap` | 2 |
| Header bar, logo, nav, actions | `.wrap.fx`, `.fx` | 11 |
| Header search (overlay below 1024 px) | `.input`, `.icon-btn` + own | 9 |
| Mega menu | `.wrap.g` + own (hover/focus open) | 9 |
| Overlays, mobile nav, mini cart | `.fx.sb` head, `.g.gs` foot + own (drawer) | 22 |
| Line item (mini cart, cart, summary) | `.item` + `.ofc.r` image, `.muted.sm` details, `.link-btn` | 8 (+ 2-3 per size) |
| Product card | `.box.ar1` media, `.ofc` image, `.up.muted` category, `.price`, `.btn` | 8 |
| Post card | `a.box`, `.ofc.ar32`, `.g` body, `.up.accent`, `.muted`, `.muted.sm` | 3 |
| Category tile | `.ofc.ar32` + own (label on the photo) | 5 |
| Price, badge | own (shared by every card and page) | 5 + 2 |
| Skeleton | the real card elements + `.skeleton` | 3 |
| Shop/journal layout, sidebar, widgets, mini product | `.g`, `.box.pad`, `.fx` + own | 19 |
| Pagination | `ul.fx.wr` + own | 5 |
| Search page | `.fx` form, `.g` results, `.box.muted` empty + own | 8 |
| Buttons | own system (`.btn`, `--primary`, `--secondary`, `--small`, `--block`) | 13 |
| Fields and form grid | `.field.g`, `.g.form-grid` + own | 17 |
| Note (demo notice, thank-you) | own | 2 |
| Quantity stepper | own | 7 |
| Product page | `.split`, `.box.ar1` gallery, `.ofc`, `.fx` thumbs, `.box.pad.g` buy form, `.g.gs.muted` USPs, `.box` specs | 21 |
| Cart and checkout | `.split`, `.box`, `.box.pad`, `.fx.sb` totals rows, `.g.gl` form | 25 |
| Hero | `.ofc` image, `.fx.wr` buttons + own | 13 |
| USPs, newsletter block | `.box.pad.g`, `.fx`, `.muted`; `.g` + own | 11 |
| Post, prose, gear, contact details, credits | `.ofc.ar32`, `.muted.sm`, `.box.pad`, `.g.gs.sm` + own | 20 |
| Footer, newsletter form | `.wrap.g.gl`, `.g.gs`, `.fx.wr` + own | 9 |

Before and after (Arjen, 2026-12-06: "I'm quite sure we don't need 32 kB"):

| | Source | Minified | Gzip |
|---|---|---|---|
| Before: one `site.css` | 32.7 kB | | |
| Before: split into 8 files, same rules | 34.4 kB | 27.1 kB | 9.2 kB |
| After: `site.css` + `shop.css` | 25.1 kB | **19.1 kB** | **6.0 kB** |

No selector in either file is unused (checked against every built page and the markup `site.js` renders). The one
prefix kept is `-webkit-text-size-adjust` (Safari has no unprefixed one) and the `-webkit-line-clamp` box for the
two-line product name.

Rule: text widths in `em`, never `ch`. A `ch` is the width of the font's "0", so a `max-width: 14ch` changes on the
font swap and moves the text (it shifted the home hero).

### Fonts

| | Inter (body, UI, buttons, prices, logo) | Fraunces (h1-h3, hero, product name on the product page) |
|---|---|---|
| File | `shared/fonts/inter-latin-400-700.woff2`, **27,008 B** | `shared/fonts/fraunces-latin-600.woff2`, **17,960 B** |
| Cut | variable, `wght` limited to 400-700 (all the CSS uses), latin | static instance: wght 600, opsz 72, SOFT 0, WONK 0, latin |
| Licence | SIL OFL 1.1 (`shared/fonts/LICENSE-inter.txt`) | SIL OFL 1.1 (`shared/fonts/LICENSE-fraunces.txt`) |

Inter was the full variable font (100-900, 48 kB); cut to 400-700 it is 27.0 kB. Three static instances (400, 600,
700) would be 16.9 + 17.3 + 17.4 = 51.6 kB, so the variable file wins. Fraunces from google/fonts
(`ofl/fraunces`), instanced and subset with fontTools.

The `latin` subset: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329,
U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD.

Both are preloaded (head order above), with `font-display: swap` as the safety net. The web font faces:

```css
@font-face { font-family: Inter; src: url(inter-latin-400-700.woff2) format("woff2"); font-weight: 400 700;
  font-style: normal; font-display: swap; }
@font-face { font-family: Fraunces; src: url(fraunces-latin-600.woff2) format("woff2"); font-weight: 600;
  font-style: normal; font-display: swap; }
```

The metric-matched fallbacks are in `shared/css/site.css`, so all three builds get the same ones (Astro uses
them through `fallbacks` with `optimizedFallbacks: false`; WordPress and Next.js need nothing extra, Next.js sets
`adjustFontFallback: false` and `fallback: ['Inter Fallback', 'system-ui', 'sans-serif']` /
`['Fraunces Fallback', 'Georgia', 'serif']`):

```css
@font-face { font-family: "Inter Fallback"; src: local("Arial"), local("ArialMT"); font-weight: 400 500;
  size-adjust: 106.4%; ascent-override: 91.05%; descent-override: 22.67%; line-gap-override: 0%; }
@font-face { font-family: "Inter Fallback"; src: local("Arial Bold"), local("Arial-BoldMT"); font-weight: 600 700;
  size-adjust: 102%; ascent-override: 94.98%; descent-override: 23.65%; line-gap-override: 0%; }
@font-face { font-family: "Fraunces Fallback"; src: local("Times New Roman Bold"), local("TimesNewRomanPS-BoldMT");
  font-weight: 600; size-adjust: 101.6%; ascent-override: 96.26%; descent-override: 25.1%; line-gap-override: 0%; }
```

```css
:root {
  --font-body: Inter, "Inter Fallback", system-ui, sans-serif;
  --font-heading: Fraunces, "Fraunces Fallback", Georgia, serif;
}
```

(Astro overrides the two with its hashed family names: `--font-body: var(--font-inter)`,
`--font-heading: var(--font-fraunces)`.)

How the values were found: `size-adjust` is the width of the site's own headings and body text in the web font
divided by the width in the local face, measured in Chrome; the overrides are the web font's ascent and descent
(Inter 1984/-494 of 2048, Fraunces 1956/-510 of 2000) divided by `size-adjust`. A real bold local face is used for
the bold weights: Astro's generated fallbacks (Arial regular for every weight, Times New Roman at 500 for a 600
heading) let the browser fake the bold, which was 7-9 % wider and shifted the hero. With these, every heading,
paragraph, button and price measured the same box with and without the web fonts at 390 and 1440 px, and CLS was 0
on every page with the font responses held back 2 s.

## Order of work

1. Catalog + images + content (`content/`), shared CSS/JS (`shared/`), Astro build: the reference.
2. Next.js and WordPress (WooCommerce on the SQLite integration; fall back to MariaDB only if WooCommerce breaks
   on SQLite) ported from Astro's built HTML, in parallel.
3. Checks: same HTML structure (diff the built pages), visual check in Chrome at 390 px and 1440 px, cart flow in
   all three, CLS 0 (including the cart page and drawer), a quick LCP check only where needed.
