# One shop, three frameworks: WordPress vs Next.js vs Astro

Fieldnote, an invented outdoor shop with a journal, built three times, each one the fast way. Same design and CSS,
same 36 products in 6 categories, same 12 journal posts, same photos, same URL structure. Differences only where the
framework itself does it differently.

| Build | How it is built |
|---|---|
| **WordPress 7.1** with WooCommerce | A lean classic theme ([wordpress/theme/fieldnote](wordpress/theme/fieldnote)) that prints its own `<head>`, AVIF image sizes, the cart over WooCommerce's Store API. The [Core Web Vitals plugin](https://www.corewebvitals.io/wp-core-web-vitals) only for its page cache (advanced-cache dropin) and the speculation rules; its front-end optimisations are off. WordPress cron runs from `bin/serve.sh` (`DISABLE_WP_CRON`), not on a visitor's request. SQLite, php-fpm with OPcache. |
| **Next.js 16.5** | App Router, server components, pages prerendered with ISR (`revalidate = 3600`), client components only for what you click (cart, gallery, buy form, header, newsletter). Every link inside the shop is a `next/link` ([nextjs/components/A.tsx](nextjs/components/A.tsx)): after the first page, a click is a client-side navigation (a soft navigation in Chrome), with the RSC data of the next page prefetched from the edge cache. No speculation rules. The fonts are its own files with their own `@font-face` and a preload each, as in WordPress (no `next/font`). |
| **Astro 7.4** | A static build served as files. The Node adapter renders only `/astro/search/` and `/astro/api/search/` on demand ([astro/astro.config.mjs](astro/astro.config.mjs)). No framework code in the browser. |

In all three: the LCP image preloaded and requested with high priority, responsive AVIF with width and height, the
stylesheets as external files of at most 15 kB each, deferred JavaScript (one script, [shared/site.js](shared/site.js),
in WordPress and Astro; the same behaviour in React client components in Next.js), fallback fonts sized to Inter and
Fraunces so the font swap moves nothing, and a fast next page: speculation rules (prerender, eager) in WordPress and
Astro, `next/link` with prefetching in Next.js.

**Search** renders the page's own query on the server in all three: a PHP template in WordPress (the page cache
skips `?q=`), a server component in Next.js, an on-demand route in Astro. A query typed on the page goes to each
build's search API. WordPress runs a real database query (about 34 ms for "boot"); Next.js and Astro rank the same
catalogue and wait 31 ms, so the search takes as long in all three.

## Results

Measured 7 and 8 December 2026, medians of 6 rounds. On a phone (390 px, CPU 4x slower) on slow 4G, a first visit
with an empty cache, LCP in seconds:

| Page | WordPress | Next.js | Astro |
|---|---:|---:|---:|
| Home | 1.7 | 1.9 | 1.7 |
| Shop | 1.5 | 1.5 | 1.6 |
| Product | 1.6 | 1.5 | 1.5 |
| Journal | 1.7 | 1.9 | 1.6 |
| Post | 1.7 | 1.8 | 1.6 |
| Search | 1.3 | 1.2 | 1.3 |

On the same phone and line, a repeat visit shows its LCP in about 0.3 s and a click to the next page in 0.1 to
0.4 s. INP stays under 60 ms and CLS is 0.00 everywhere. On fast 4G a first visit takes about 0.6 s, on an
unthrottled desktop about 0.2 s.

Built right, all three are about equally fast.

Which result files feed these numbers (all in [bench/results](bench/results), each `.jsonl` with its `.md` summary):

| Numbers | File |
|---|---|
| Slow 4G (kernel line), every page but search | `matrix-cf-kernel` |
| Slow 4G (kernel line), search | `matrix-cf-kernel-search` |
| Fast 4G and desktop, WordPress and Astro | `matrix-cf` |
| Fast 4G and desktop, Next.js | `matrix-cf-next` |
| Fast 4G and desktop, search | `matrix-cf-search-final` |

The other files in `bench/results` and `bench/raw` are earlier runs. The PageSpeed Insights and Lighthouse
screenshots of the three home pages are in the same folder.

## How it was measured

- **Server.** One Caddy on `127.0.0.1:8100` ([server/Caddyfile](server/Caddyfile)) serves all three under
  `/wordpress/`, `/nextjs/` and `/astro/` on one host. A Cloudflare Tunnel ([bin/tunnel.sh](bin/tunnel.sh)) puts it
  behind Cloudflare, with a cache rule on the zone that serves full pages from the edge, so every build gets its HTML
  from the same Cloudflare server near the visitor.
- **Browser.** [bench/matrix.mjs](bench/matrix.mjs) drives a visible Chrome (Puppeteer, `headless: false`), 6
  rounds, the builds in random order per round.
- **Profiles.** Desktop (1440 px, no throttling); fast 4G (9 Mbit/s down, 1.5 up, 60 ms round trip) and slow 4G
  (1.6 Mbit/s down, 0.75 up, 150 ms) on a phone (390 px, DPR 3, CPU 4x slower). The 4G lines are one shared line per
  browser through [bench/throttle-proxy.mjs](bench/throttle-proxy.mjs). For the final slow 4G numbers the line is
  shaped in the macOS kernel instead (`KERNEL_LINE=1` with `sudo bench/kernel-line.sh on`): dummynet, only for the
  test host's Cloudflare addresses, so Cloudflare sees a slow client as it would with a real phone. It switches
  itself off after 3 hours.
- **Arrivals.** Per page type (home, shop, product, journal, post, search) three ways: a first visit with an empty
  cache, a repeat visit of the same URL in a new tab, and a click from another page of the site after 3 s (the
  speculation rules prerender the target in WordPress and Astro; in Next.js `next/link` has prefetched it, and the
  click counts as a soft navigation, a page view of its own; for search: type in the header search, press Enter).
- **Metrics.** LCP, INP and CLS from Google's [web-vitals](https://github.com/GoogleChrome/web-vitals) library,
  after a set of interactions on every page (menu or header search, add to cart, size and buy on the product page,
  typing on the search page). [bench/matrix-summary.mjs](bench/matrix-summary.mjs) makes the median (and p75) tables.

## Run it yourself

Requirements: PHP 8.1+ with `pdo_sqlite` and GD with AVIF, php-fpm, Node 22.23+ (Astro 7's minimum), Caddy, curl,
unzip. `wordpress/setup.sh` downloads wp-cli, WordPress, WooCommerce and the Core Web Vitals plugin itself.
Optional: `cloudflared` for the tunnel. For the measurements: Google Chrome in `/Applications` and Puppeteer installed
globally under `/opt/homebrew/lib/node_modules` (the scripts load it from there), on a Mac for the kernel line.

```bash
git clone https://github.com/corewebvitals/wordpress-vs-nextjs-vs-astro.git
cd wordpress-vs-nextjs-vs-astro
FN_PUBLIC_URL=https://your-host bin/build.sh   # content, Next.js, Astro, then WordPress
bin/serve.sh                                   # php-fpm + WordPress cron, next start, Astro's server, Caddy on 127.0.0.1:8100
bin/tunnel.sh                                  # optional: Cloudflare Tunnel (one-time setup in the script's comments)
```

`FN_PUBLIC_URL` is the address the sites are reached on (WordPress stores it). `CWV_PLUGIN=none` builds WordPress
without the plugin.

Measure:

```bash
node bench/throttle-proxy.mjs 8899 1.6 0.75 150 &     # slow 4G line
node bench/throttle-proxy.mjs 8898 9 1.5 60 &         # fast 4G line
OUT=bench/results/matrix.jsonl node bench/matrix.mjs https://your-host 6 desktop,fast4g,slow4g
node bench/matrix-summary.mjs bench/results/matrix.jsonl > bench/results/matrix.md

# slow 4G shaped in the kernel (macOS)
sudo FN_HOST=your-host bench/kernel-line.sh on
KERNEL_LINE=1 OUT=bench/results/matrix-kernel.jsonl node bench/matrix.mjs https://your-host 6 slow4g
sudo bench/kernel-line.sh off
```

`ONLY=astro:post` limits a run to one build and page type.

| Script | What it does |
|---|---|
| [bin/build.sh](bin/build.sh) | Builds the content, Next.js and Astro, and installs WordPress ([wordpress/setup.sh](wordpress/setup.sh)) |
| [bin/serve.sh](bin/serve.sh) | Starts (or `stop`s) php-fpm, the WordPress cron loop, `next start`, Astro's server and Caddy |
| [bin/tunnel.sh](bin/tunnel.sh) | Starts (or `off`) the Cloudflare Tunnel to `127.0.0.1:8100` |
| [bench/matrix.mjs](bench/matrix.mjs) | The measurements: profiles x page types x arrivals, in a visible Chrome |
| [bench/matrix-summary.mjs](bench/matrix-summary.mjs) | Median and p75 tables from a matrix `.jsonl` |
| [bench/throttle-proxy.mjs](bench/throttle-proxy.mjs) | One shared throttled line for everything a browser loads |
| [bench/kernel-line.sh](bench/kernel-line.sh) | Slow 4G in the macOS kernel for the test host only (`on`, `off`, `status`) |

The other scripts in `bench/` and `bin/` are from earlier rounds of this test.

This repo started as a small magazine built three times (5 December 2026); that version is in the git history at
commit `b4a32b8`.

## License

Code: MIT. Text: invented for this test, free to reuse. Photos: [Unsplash License](https://unsplash.com/license),
credited per article. Inter: SIL Open Font License ([shared/fonts/LICENSE-inter.txt](shared/fonts/LICENSE-inter.txt)).

Made by [Arjen Karel](https://www.corewebvitals.io), corewebvitals.io.
