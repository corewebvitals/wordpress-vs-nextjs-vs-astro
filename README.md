# One site, three frameworks: WordPress vs Next.js vs Astro

The same small magazine, built three times, each one the fast way:

| Build | How it is built | Live (while the test server runs) |
|---|---|---|
| **WordPress 7.1** | Lean classic theme, vanilla JavaScript (inline), AVIF images, the [Core Web Vitals plugin](https://www.corewebvitals.io/wp-core-web-vitals) for its page cache (advanced-cache dropin) and speculation rules only | [/wordpress/](https://mac-mini-van-arjen.taild2b7ea.ts.net:8443/wordpress/) |
| **Next.js 16.5** | App Router, server components, every page prerendered with ISR (`revalidate = 3600`), `next/image`, `next/font`, three small client components | [/nextjs/](https://mac-mini-van-arjen.taild2b7ea.ts.net:8443/nextjs/) |
| **Astro 7.4** | Static build, `<Picture>` with AVIF, the Fonts API, the same vanilla JavaScript as WordPress | [/astro/](https://mac-mini-van-arjen.taild2b7ea.ts.net:8443/astro/) |

Same design (one stylesheet), same text, same photos, same page heights to the pixel, same server, same network.
The only thing that differs is the framework, and what each framework does by default when you do it right.

## Results (5 December 2026)

Under the test conditions (phone, CPU 4x slower, slow 4G as one shared line, empty cache) **every page of every
build is good on all three Core Web Vitals**, at the median and at p75: LCP 1.2 to 1.7 s, INP 40 to 56 ms, CLS 0.
Built right, none of the three is slow, and on LCP they are within 110 ms of each other. The differences are in the
details: in how much script the phone has to run, in when a tap starts to work, and in how a test can fool you
(see "What we fixed").

**A real visit in Chrome** ([bench/real-chrome.mjs](bench/real-chrome.mjs)): phone, CPU 4x slower, slow 4G, empty
cache, 25 rounds per page, median. Scroll down and up, menu, FAQ, form, filter, search. LCP, CLS and INP from
Google's `web-vitals` library.

| Page | Metric | WordPress | Next.js | Astro |
|---|---|---|---|---|
| Home | LCP | 1,520 ms | 1,524 ms | 1,572 ms |
| Archive | LCP | 1,524 ms | 1,632 ms | 1,576 ms |
| Article | LCP | 1,224 ms | 1,244 ms | 1,236 ms |
| All pages | INP | 40–48 ms | 40 ms | 40–48 ms |
| All pages | CLS | 0 | 0 | 0 |
| All pages | FCP | 772–776 ms | 988–1,068 ms | 804–812 ms |

p75 is within 30 ms of the median everywhere. First paint is about 0.2 s later on Next.js: its stylesheet is a file
the page waits for, where WordPress and Astro put theirs inline.

**The next page** ([bench/navigation.mjs](bench/navigation.mjs)): tap to the new page painted, median of 25. The
80 ms between finger down and up is included.

| Step | WordPress | Next.js | Astro |
|---|---|---|---|
| Home → article | 138 ms (prerendered 25/25) | 115 ms (client-side) | 142 ms (prerendered 25/25) |
| Article → related article | 135 ms (prerendered 25/25) | 104 ms (client-side) | 133 ms (prerendered 25/25) |

All three are instant to a person. A prerender activates within 10 ms of the finger lifting; Chrome then paints it
about 55 ms later. Next.js swaps the page in place in about 20–30 ms, because the next page's data was prefetched.

**A tap while the page is still loading** ([bench/interactions.mjs](bench/interactions.mjs)): the menu opened 10 of 10
times on WordPress and on Astro, at once: both have their 1.65 kB of script inline at the end of the page, so the
handler is there as soon as the button is. On **Next.js 0 of 10**: until React has hydrated, the button has no
handler and the tap is lost. INP doesn't see a lost tap: nothing happened, so there is nothing to measure.

**What the browser has to run** (one traced visit per page, [proof/screenshots/traces](proof/screenshots/traces)):
WordPress 14–17 ms of scripting on the main thread in the first 5 s, Astro 14–18 ms, **Next.js 123–146 ms** (the
DevTools summary in each screenshot). On one
line the browser gets the LCP image first and Next.js's 155–174 kB of scripts (Low priority) after it, so hydration
runs after LCP, at 1.9 to 2.2 s: one task of 41–53 ms and a handful of 5–10 ms ones. Good for LCP; it is also why an
early tap is lost. On a phone that is slower than CPU 4x, or with more components, that task grows.

**Lighthouse** (mobile, its own simulated throttling, 5 runs, median; [proof/lighthouse](proof/lighthouse)):

| Page | WordPress | Next.js | Astro |
|---|---|---|---|
| Home | 100 · LCP 1.1 s · JS 0 files | 100 · LCP 1.2 s · JS 155 kB (8 files) | 100 · LCP 1.1 s · JS 0 files |
| Archive | 100 · LCP 1.1 s | 99 · LCP 2.3 s · JS 174 kB · HTML 22 kB | 100 · LCP 1.2 s |
| Article | 100 · LCP 1.1 s | 100 · LCP 1.7 s · JS 174 kB | 100 · LCP 1.1 s |

Lighthouse's simulation counts Next.js's scripts against LCP; the real visits on one line don't. A score of 99 or
100 for all three says little either way.

**Server time** on the machine itself ([bench/ttfb.sh](bench/ttfb.sh), 200 requests, median): WordPress from the
plugin's page cache 0.5–0.6 ms, Next.js 0.7–1.0 ms, Astro 0.3–0.4 ms. WordPress without its page cache: 14–17 ms.

The notes behind every number, and what could skew them: [measurements.md](measurements.md).

## What we fixed on the way (and what your own tests may get wrong)

The first full run said the WordPress archive took 4.2 s and Next.js lost about 0.7 s on every article. Both were
wrong, and each of the three builds still had something to fix. Each fix shows in LCP. In order (LCP median of 25 rounds, ms; `node bench/summary.mjs` on the files in
[bench/results](bench/results)):

| Page | Build | DevTools throttling | after 1 | after 2 | after 3 | after 4 and 5 (final) |
|---|---|---:|---:|---:|---:|---:|
| Home | WordPress | 2,340 | 1,768 | 1,756 | 1,516 | 1,520 |
| Home | Next.js | 2,524 | 1,756 | 1,556 | 1,540 | 1,524 |
| Home | Astro | 2,340 | 2,004 | 1,988 | 1,600 | 1,572 |
| Archive | WordPress | 4,172 | 1,948 | 1,916 | 1,696 | 1,524 |
| Archive | Next.js | 2,972 | 3,208 | 1,632 | 1,624 | 1,632 |
| Archive | Astro | 3,112 | 3,124 | 2,004 | 1,596 | 1,576 |
| Article | WordPress | 1,008 | 1,432 | 1,364 | 1,536 | 1,224 |
| Article | Next.js | 1,712 | 1,540 | 1,240 | 1,236 | 1,244 |
| Article | Astro | 1,008 | 1,672 | 1,672 | 1,260 | 1,236 |

The first column is the old method; each next one is on one line, after the fixes numbered below. The DevTools
column looks better on two articles only because DevTools throttling doesn't slow the connection setup: the first
byte came at 151 ms instead of about 680 ms. Counted from that first byte, the same WordPress build was faster on
one line (751 vs 857 ms); Astro's was slower (991 ms), because its font went first (fix 2).

1. **DevTools throttling is not a slow line.** `page.emulateNetworkConditions()` (and Lighthouse's "devtools" mode)
   throttles per page: every prerendered page gets a line of its own, so prerenders look free; and it shares the
   bandwidth over all requests regardless of priority, so the WordPress archive's eager card images slowed its LCP
   image to 4.2 s. A phone has one line: [bench/throttle-proxy.mjs](bench/throttle-proxy.mjs) is that line, with a
   fresh Chrome per visit.
2. **On one line, the `<head>` order is the download order.** The server writes responses in the order the browser
   asks; once the bytes are in the socket buffers, HTTP/2 priorities can't reorder them. The WordPress plugin puts the
   LCP image preload before the font. Astro's `<Font preload>` and `next/font` put the font first (React always
   orders font preloads before image preloads). Fixed: the LCP image preload first in Astro (`getImage()` in the
   layout), and `preload: false` on the font in Next.js; the first archive card eager with `fetchpriority="high"` in
   both.
3. **A render-blocking stylesheet behind the image.** With the image first, Astro's 2 kB stylesheet file queued
   behind it: first paint at 1.9 s. Fixed with `inlineStylesheets: 'always'`. And Next.js offered a 1,280 px image
   where WordPress and Astro jumped from 1,024 to 1,536, so a phone at DPR 3 downloaded 135 kB instead of about
   100 kB. All three now offer the same widths.
4. **Don't preload the font.** Even after the image, a preloaded font often shares the line with it: 19 of 25
   WordPress and 10 of 25 Astro article visits took about 1.55 s instead of 1.2 s. Without the preload, Astro's article
   landed at 1.23 s every time ([variant](bench/results/real-chrome-astro-article-no-font-preload.json)). With a fallback
   scaled to the font's metrics the later swap shifts nothing. Removed in all three.
5. **The plugin only for what a theme can't do.** Our WordPress plugin ran with its default settings: it combined
   the CSS into a file, deferred the script, caught early taps to replay them later, and picked the eager images
   itself. A theme built right doesn't need that. Now the theme prints its own head and inlines its 2 kB script, as
   Astro does; the plugin serves the page cache and prints the speculation rules, nothing else. The WordPress archive
   went from 1,696 to 1,524 ms, first paint from about 1.0 to 0.78 s, and an early tap now works at once instead of
   0.76 s later.

One more thing we ran into: **Chrome turns speculation rules off when a second DevTools session attaches to the
page.** One `page.createCDPSession()` with `Network.enable`: 0 of 5 visits prerendered, against 5 of 5 without it
([bench/speculation-devtools-check.mjs](bench/speculation-devtools-check.mjs),
[log](bench/raw/speculation-devtools-check.log)). The scripts only use Puppeteer's own connection.

## What "done right" means here

Every build gets the same treatment. Nothing exotic, just the things every fast site does:

- **The LCP image is found early and loaded first.** A preload for it as the first request in `<head>`;
  `fetchpriority="high"` and `loading="eager"` on the hero image, `loading="lazy"` on the rest, responsive
  `srcset` with the same widths in all three builds and real `sizes`, AVIF. Nothing render-blocking behind it: the
  CSS (2–3 kB) is inline or asked for before the image.
- **No layout shift.** Every image has its width and height. The web font (one variable Inter file, 48 kB) is
  not preloaded (a preloaded font shares the slow line with the LCP image) and swaps against a local Arial scaled to
  Inter's metrics (`size-adjust`, `ascent-override`, `descent-override`), so the swap moves nothing. The newsletter message has its space reserved.
- **Little JavaScript, there when it's needed, and it yields.** WordPress and Astro put the same 2 kB script inline
  at the end of the page, so a tap works as soon as the page is there. Each handler changes what the visitor sees first, then yields to the main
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
none of it). Sub-sizes as AVIF through `image_editor_output_format`, plus a 1,280 px size so it offers the same widths
as the other two. One thing to know: GD's AVIF quality scale runs
high. At WordPress's default (82) a 1024 px photo is about 190 kB; at 45 it is about 65 kB, the weight Next.js
and Astro produce with their defaults ([functions.php](wordpress/theme/fieldnote/functions.php)). The theme prints
the head itself in the order a slow line needs: the LCP image preload first, then the font faces and the 2.7 kB
stylesheet inline; the script inline at the end of the body. The plugin does only what a theme can't: the page cache
and the speculation rules ("Custom", prerender, eager; the default, Adaptive, prefetches every link and prerenders on
hover). Its front-end optimisations (script deferral, CSS combining, LCP detection, lazy loading) are off: a theme
built right doesn't need them ([setup.sh](wordpress/setup.sh)). WordPress runs on SQLite, behind php-fpm (8 workers,
OPcache on).

**Next.js** ([nextjs](nextjs)): `next build` and `next start` (Node). The home, the archive and all twelve articles
are prerendered (`generateStaticParams`) with `revalidate = 3600`. Images through `next/image` (AVIF and WebP,
on-demand, cached; `priority` on the hero and the first archive card). The font through `next/font/local` with
`adjustFontFallback` and `preload: false`, as in the other two builds (React would also print it before the image
preload; [layout.tsx](nextjs/app/layout.tsx)). The menu button, the archive
filter and the newsletter form are client components; everything else is a server component. `compress: false`
because the front server compresses all three builds the same way.

**Astro** ([astro](astro)): `output: 'static'`. Images through `<Picture formats={['avif']}>`, made at build time;
the layout preloads the LCP image with `getImage()` ([Base.astro](astro/src/layouts/Base.astro)).
The font through the Fonts API (`fontProviders.local()`, optimized fallback, no preload). The stylesheet inline
(`inlineStylesheets: 'always'`). The shared `site.js` is bundled as a module script, small enough that Astro inlines
it (1.65 kB). No framework code is sent to the browser.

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
[Core Web Vitals plugin](https://www.corewebvitals.io/wp-core-web-vitals) 8.0.0 and activates it for its page cache and
speculation rules (prerender, eager), with its front-end optimisations off; `CWV_PLUGIN=none` builds WordPress without
it.

### The measurements

Every test runs in a **visible Chrome window** (never headless), one at a time, builds in random order per round.
All of them in one go: `bin/bench-all.sh https://your-host 25`. It starts the shared slow line
([bench/throttle-proxy.mjs](bench/throttle-proxy.mjs), 1.6 Mbit/s down, 750 kbit/s up, 150 ms round trip) and every
browser test runs behind it; `LINE=devtools` runs a script with Chrome's own per-page throttling instead.

| Script | What it does | Result |
|---|---|---|
| [bench/real-chrome.mjs](bench/real-chrome.mjs) | A real visit per page: load, scroll down and up with the mouse wheel, open the menu, the FAQ, the form, the filter, the search. LCP, CLS and INP from Google's [web-vitals](https://github.com/GoogleChrome/web-vitals) library, as CrUX counts them. Phone, CPU 4x slower, slow 4G as one shared line, empty cache. 25 rounds. | [real-chrome.json](bench/results/real-chrome.json) |
| [bench/navigation.mjs](bench/navigation.mjs) | The next page: home, tap the featured article, then tap a related article. Time from the tap to the new page on screen. WordPress and Astro with speculation rules (prerender, eager), Next.js with its client-side navigation and `<Link>` prefetch. Fresh browser per visit. 25 rounds. | [navigation.json](bench/results/navigation.json) |
| [bench/interactions.mjs](bench/interactions.mjs) | Each interaction on its own, including a tap on the menu while the page is still loading. 10 rounds. | [interactions.json](bench/results/interactions.json) |
| [bench/lighthouse.sh](bench/lighthouse.sh) | Lighthouse, mobile, 5 runs per page and build. | [lighthouse.json](bench/results/lighthouse.json) |
| [bench/ttfb.sh](bench/ttfb.sh) | Server time on the machine itself, 200 requests per URL; WordPress from its page cache and without it. | [bench/raw/ttfb.log](bench/raw/ttfb.log) |
| [bench/speculation-devtools-check.mjs](bench/speculation-devtools-check.mjs) | Does a second DevTools session switch speculation rules off? The same visit without throttling, with Puppeteer's throttling, and with an extra CDP session. | [log](bench/raw/speculation-devtools-check.log) |
| [bench/summary.mjs](bench/summary.mjs) | Medians of several result files side by side. | |
| [bench/screenshots.mjs](bench/screenshots.mjs) | Full-page screenshots at 390 and 1280 px. | [proof/screenshots/pages](proof/screenshots/pages) |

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
