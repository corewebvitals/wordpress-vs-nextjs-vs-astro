# One site, three frameworks: WordPress vs Next.js vs Astro

The same small magazine, built three times, each one the fast way:

| Build | How it is built | Live (while the test server runs) |
|---|---|---|
| **WordPress 7.1** | Lean classic theme, vanilla JavaScript (deferred), AVIF images, the [Core Web Vitals plugin](https://www.corewebvitals.io/wp-core-web-vitals) with its page cache (advanced-cache dropin) | [/wordpress/](https://mac-mini-van-arjen.taild2b7ea.ts.net:8443/wordpress/) |
| **Next.js 16.5** | App Router, server components, every page prerendered with ISR (`revalidate = 3600`), `next/image`, `next/font`, three small client components | [/nextjs/](https://mac-mini-van-arjen.taild2b7ea.ts.net:8443/nextjs/) |
| **Astro 7.4** | Static build, `<Picture>` with AVIF, the Fonts API, the same vanilla JavaScript as WordPress | [/astro/](https://mac-mini-van-arjen.taild2b7ea.ts.net:8443/astro/) |

Same design (one stylesheet), same text, same photos, same page heights to the pixel, same server, same network.
The only thing that differs is the framework, and what each framework does by default when you do it right.

## Results (5 December 2026)

Under the test conditions (phone, CPU 4x slower, slow 4G, empty cache) INP and CLS are good on every page of every
build. LCP is under 2.5 s on every article and on the WordPress and Astro home pages, just over it on the Next.js
home (2,524 ms), and over it on the photo-heavy archive for all three (2,972 to 4,172 ms): on a line of 1.6 Mbit/s a
few hundred kilobytes of photos take that long. The differences between the builds are in the details, and the
details are the JavaScript.

**A real visit in Chrome** ([bench/real-chrome.mjs](bench/real-chrome.mjs)): phone, CPU 4x slower, slow 4G, empty
cache, 25 rounds per page, median. Scroll down and up, menu, FAQ, form, filter, search. LCP, CLS and INP from
Google's `web-vitals` library.

| Page | Metric | WordPress | Next.js | Astro |
|---|---|---|---|---|
| Home | LCP | 2,340 ms | 2,524 ms | 2,340 ms |
| Archive | LCP | 4,172 ms ¹ | 2,972 ms | 3,112 ms |
| Article | LCP | 1,008 ms | 1,712 ms | 1,008 ms |
| All pages | INP | 40–48 ms | 40 ms | 40 ms |
| All pages | CLS | 0 | 0 (article 0.0002) | 0 |
| All pages | FCP | 472 ms | 588–656 ms | 508–524 ms |

¹ The plugin's LCP detection: it collects which images are in view on phone, tablet and desktop, and keeps the
**union** out of lazy loading. On desktop six cards are in view, so a phone also loads six images eagerly while it
shows one, and they share the slow line with the LCP image. With the detection switched off the archive is
**3,040 ms** (10 rounds, [real-chrome-wp-archive-lcp-auto-off.json](bench/results/real-chrome-wp-archive-lcp-auto-off.json)).

**The next page** ([bench/navigation.mjs](bench/navigation.mjs)): tap to the new page painted, median of 25. The
80 ms between finger down and up is included.

| Step | WordPress | Next.js | Astro |
|---|---|---|---|
| Home → article | 145 ms (prerendered 25/25) | 111 ms (client-side) | 141 ms (prerendered 25/25) |
| Article → related article | 138 ms (prerendered 25/25) | 99 ms (client-side) | 133 ms (prerendered 25/25) |

All three are instant to a person. A prerender activates within 10 ms of the finger lifting; Chrome then paints it
about 55 ms later. Next.js swaps the page in place in about 25–30 ms, because the next page's data was prefetched.

**A tap while the page is still loading** ([bench/interactions.mjs](bench/interactions.mjs), slow 4G): the menu
opened 10 of 10 times on WordPress and Astro, **0 of 10 on Next.js**: until React has hydrated, the button has no
handler and the tap is lost.

**What the browser has to run** (one traced visit per page, main-thread scripting in the first 5 s,
[proof/screenshots/traces](proof/screenshots/traces)): WordPress 16–21 ms, Astro 15–16 ms, **Next.js 124–136 ms**,
almost all of it in one hydration task right before LCP.

**Lighthouse** (mobile, 5 runs, median; [proof/lighthouse](proof/lighthouse)):

| Page | WordPress | Next.js | Astro |
|---|---|---|---|
| Home | 100 · LCP 1.1 s · JS 1.5 kB | 100 · LCP 1.1 s · JS 155 kB (8 files) | 100 · LCP 1.2 s · JS 0 |
| Archive | 100 · LCP 1.1 s | 99 · LCP 2.2 s · JS 174 kB · HTML 22 kB | 100 · LCP 1.2 s |
| Article | 100 · LCP 0.9 s | 100 · LCP 1.1 s · JS 174 kB | 100 · LCP 1.1 s |

**Server time** on the machine itself ([bench/ttfb.sh](bench/ttfb.sh), 200 requests, median): WordPress from the
plugin's page cache 0.6 ms, Next.js 0.7–1.1 ms, Astro 0.3 ms. WordPress without its page cache: 14–16 ms.

The notes behind every number, and what could skew them: [measurements.md](measurements.md).

## What "done right" means here

Every build gets the same treatment. Nothing exotic, just the things every fast site does:

- **The LCP image is found early and loaded first.** `fetchpriority="high"` and `loading="eager"` on the hero
  image, `loading="lazy"` on the rest, responsive `srcset` and real `sizes`, AVIF.
- **No layout shift.** Every image has its width and height. The web font (one variable Inter file, 48 kB) is
  preloaded and swaps against a local Arial scaled to Inter's metrics (`size-adjust`, `ascent-override`,
  `descent-override`), so the swap moves nothing. The newsletter message has its space reserved.
- **Little JavaScript, and it yields.** Each handler changes what the visitor sees first, then yields to the main
  thread (`scheduler.yield()`, with a `setTimeout` fallback), then does the rest
  ([shared/site.js](shared/site.js)). In React the same idea is `useDeferredValue`: the pressed button is urgent
  state, the filtered list renders from a deferred copy ([nextjs/components/ArchiveList.tsx](nextjs/components/ArchiveList.tsx)).
- **HTML from a cache, never built per visit.** WordPress: the plugin's page cache, served by its
  advanced-cache dropin before WordPress loads. Next.js: prerendered at build, ISR keeps it fresh. Astro: HTML files.
- **Instant next pages.** WordPress prints speculation rules through the plugin (prerender, eagerness `eager`);
  Astro gets the same rules as one inline `<script type="speculationrules">`; Next.js prefetches links in view with
  `<Link>` and swaps the page client-side, its own way.

### Per build

**WordPress** ([wordpress/theme/fieldnote](wordpress/theme/fieldnote)): a classic PHP theme, no page builder, no
block CSS (`wp-block-library`, `global-styles` and `classic-theme-styles` removed: a theme without blocks uses
none of it). Sub-sizes as AVIF through `image_editor_output_format`. One thing to know: GD's AVIF quality scale runs
high. At WordPress's default (82) a 1024 px photo is about 190 kB; at 45 it is about 65 kB, the weight Next.js
and Astro produce with their defaults ([functions.php](wordpress/theme/fieldnote/functions.php)). The plugin runs
with its default settings, except speculation: "Custom", prerender, eager (the default, Adaptive, prefetches every
link and prerenders on hover). WordPress runs on SQLite, behind php-fpm (8 workers, OPcache on).

**Next.js** ([nextjs](nextjs)): `next build` and `next start` (Node). The home, the archive and all twelve articles
are prerendered (`generateStaticParams`) with `revalidate = 3600`. Images through `next/image` (AVIF and WebP,
on-demand, cached). The font through `next/font/local` with `adjustFontFallback`. The menu button, the archive
filter and the newsletter form are client components; everything else is a server component. `compress: false`
because the front server compresses all three builds the same way.

**Astro** ([astro](astro)): `output: 'static'`. Images through `<Picture formats={['avif']}>`, made at build time.
The font through the Fonts API (`fontProviders.local()`, optimized fallback). The shared `site.js` is bundled as a
module script. No framework code is sent to the browser.

## The test setup

- One Mac mini (Apple M4) serves all three behind one [Caddy](server/Caddyfile) (zstd/gzip for everything,
  long cache lifetimes for hashed and versioned files). Paths `/wordpress/`, `/nextjs/` and `/astro/` on one host,
  so DNS, TLS and connection setup are the same for all three.
- [Tailscale Funnel](https://tailscale.com/kb/1223/funnel) puts that one port on the public internet over HTTPS.
- The content is twelve invented articles ([content/articles](content/articles)), turned into HTML once
  ([content/build.mjs](content/build.mjs)) so all three render the same article HTML. Photos from Unsplash
  (via Picsum), credited under each article.

## Run it yourself

Requirements: Node 22+, PHP 8.1+ with `pdo_sqlite` and GD (with AVIF), php-fpm, Caddy.

```bash
git clone https://github.com/corewebvitals/wordpress-vs-nextjs-vs-astro.git
cd wordpress-vs-nextjs-vs-astro
FN_PUBLIC_URL=https://your-host bin/build.sh
bin/serve.sh            # php-fpm, next start and Caddy on 127.0.0.1:8100
bin/funnel.sh           # optional: Tailscale Funnel on port 8443
```

`FN_PUBLIC_URL` is the address the sites will be reached on (WordPress stores it). The setup downloads the
[Core Web Vitals plugin](https://www.corewebvitals.io/wp-core-web-vitals) 8.0.0 and activates it with its default
settings and speculation set to prerender, eager; `CWV_PLUGIN=none` builds WordPress without it.

### The measurements

Every test runs in a **visible Chrome window** (never headless), one at a time, builds in random order per round.
All of them in one go: `bin/bench-all.sh https://your-host 25`.

| Script | What it does | Result |
|---|---|---|
| [bench/real-chrome.mjs](bench/real-chrome.mjs) | A real visit per page: load, scroll down and up with the mouse wheel, open the menu, the FAQ, the form, the filter, the search. LCP, CLS and INP from Google's [web-vitals](https://github.com/GoogleChrome/web-vitals) library, as CrUX counts them. Phone, CPU 4x slower, slow 4G, empty cache. 25 rounds. | [real-chrome.json](bench/results/real-chrome.json) |
| [bench/navigation.mjs](bench/navigation.mjs) | The next page: home, tap the featured article, then tap a related article. Time from the tap to the new page on screen. WordPress and Astro with speculation rules (prerender, eager), Next.js with its client-side navigation and `<Link>` prefetch. Fresh browser per visit. 25 rounds. | [navigation.json](bench/results/navigation.json) |
| [bench/interactions.mjs](bench/interactions.mjs) | Each interaction on its own, including a tap on the menu while the page is still loading. 10 rounds. | [interactions.json](bench/results/interactions.json) |
| [bench/lighthouse.sh](bench/lighthouse.sh) | Lighthouse, mobile, 5 runs per page and build. | [lighthouse.json](bench/results/lighthouse.json) |
| [bench/ttfb.sh](bench/ttfb.sh) | Server time on the machine itself, 200 requests per URL; WordPress from its page cache and without it. | [bench/raw/ttfb.log](bench/raw/ttfb.log) |
| [bench/screenshots.mjs](bench/screenshots.mjs) | Full-page screenshots at 390 and 1280 px. | [proof/screenshots/pages](proof/screenshots/pages) |

One thing we ran into: **Chrome turns speculation rules off when a second DevTools session is attached to the
page.** A test that throttles through its own CDP session (`page.createCDPSession()`) never sees a prerender. The
scripts throttle through Puppeteer's own connection (`page.emulateCPUThrottling`, `page.emulateNetworkConditions`),
which Puppeteer also applies to the prerendered page, so a prerender gets the same slow network and CPU.

### The proof

[proof/](proof) holds what the numbers came from:

- `proof/lighthouse/`: the Lighthouse report of the median run per page and build (HTML and JSON).
- `proof/traces/`: a Chrome trace (with screenshots) of the same visit per page and build. Open one in Chrome
  DevTools, Performance panel, "Load profile". Tracing slows a page down: the numbers come from the untraced runs.
- `proof/screenshots/`: the pages themselves, the Lighthouse reports and the traces, photographed in Chrome.

## License

Code: MIT. Text: invented for this test, free to reuse. Photos: [Unsplash License](https://unsplash.com/license),
credited per article. Inter: SIL Open Font License ([shared/fonts/LICENSE-inter.txt](shared/fonts/LICENSE-inter.txt)).

Made by [Arjen Karel](https://www.corewebvitals.io), corewebvitals.io.
