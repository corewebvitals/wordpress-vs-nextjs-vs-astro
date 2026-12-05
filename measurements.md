# Measurements: how they were made and what could skew them

Measured 5 December 2026 on a Mac mini (Apple M4), Chrome 158.0.8127.108, Puppeteer 24.37, Lighthouse 13.7. Every
browser test runs in a visible Chrome window (not headless), one test at a time, builds in random order per round.
Raw output per test in [bench/raw](bench/raw) (logs) and [bench/results](bench/results) (JSON, one row per run).

## The setup the numbers belong to

- One machine serves all three builds behind one Caddy, under one host name (`/wordpress/`, `/nextjs/`, `/astro/`),
  public through Tailscale Funnel. DNS, TLS, compression (zstd/gzip) and cache headers are the same for all three.
- WordPress 7.1.5 on SQLite and php-fpm, the Core Web Vitals plugin 8.0.0 with its default settings, speculation set
  to prerender, eager. Next.js 16.5 (`next start`, every page prerendered, ISR). Astro 7.4 (static files). Astro
  prints the same speculation rules as WordPress.
- Throttling: Lighthouse's mobile profile everywhere: CPU 4x slower, "slow 4G" (150 ms round trip, 1.6 Mbit/s down,
  750 kbit/s up), phone viewport 390x844 at DPR 3.

## The tests

| Test | Runs | What counts |
|---|---|---|
| Real visit, `bench/real-chrome.mjs` | 25 per page and build | LCP, CLS, INP, FCP, TTFB from `web-vitals` 6 (attribution build), final values on `visibilitychange` |
| Next page, `bench/navigation.mjs` | 25 per build, 2 steps | tap (pointerdown) to the new heading and hero painted |
| Interactions, `bench/interactions.mjs` | 10 per build | Event Timing per interaction, the early tap |
| Lighthouse, `bench/lighthouse.sh` | 5 per page and build | median; the report of the median run in `proof/lighthouse` |
| Server time, `bench/ttfb.sh` | 200 per URL | time to first byte on the machine itself, no network |
| Traces, `bench/real-chrome.mjs --trace(-load)` | 1 per page and build | for the screenshots only; tracing slows a page down |

## What could skew them, and which way

1. **Speculation rules and DevTools.** Chrome switches speculation rules off when a second DevTools session is
   attached to the page (we tested: one extra `Network.enable` is enough). All throttling goes through Puppeteer's own
   connection, which Puppeteer also applies to a prerendered page (`registerSpeculativeSession`), so a prerender runs
   on the same slow network and CPU. Checked in every run: `prerendered 25/25` for WordPress and Astro.
2. **Empty cache, also for the prerenders.** Puppeteer applies "cache off" to the prerendered pages too, so every
   prerender downloads the font and images again (visible in the Astro trace: the font three times). A real visitor's
   prerenders share the cache. This makes the real-visit test harder on WordPress and Astro, not easier.
3. **When the visitor starts.** The real visit starts once the network has been quiet for 1 s (at most 20 s), plus
   1.5 s. With eager prerendering the network is rarely quiet on WordPress and Astro, so their visitor often starts
   after 20 s, when the prerenders are done. That can only lower their INP. INP was 40–48 ms everywhere, so it changes
   nothing that matters here, but it is not an identical timeline.
4. **HTTP/2 priorities.** Caddy (Go's HTTP/2) does not send high-priority responses strictly first. On the Next.js
   article the hero image (High) shares 1.6 Mbit/s with about 150 kB of JavaScript (Low) and finishes at 1.67 s; in
   Astro the hero and the font are all there is and it finishes at 0.97 s (trace:
   `proof/screenshots/traces/nextjs-article-load.jpg`). A CDN that honours priorities narrows that gap. The bytes
   remain.
5. **The plugin learns from visits.** Its LCP detection uses the visitors' own reports. Here those visitors were these
   tests (phone, and the 1280 px screenshots as desktop). The six eager archive images come from the desktop reports.
   With the detection off: archive LCP 3,040 ms instead of 4,172 ms (10 rounds,
   `bench/results/real-chrome-wp-archive-lcp-auto-off.json`).
6. **Next page timing.** For a prerender the "on screen" time is its first paint after activation (FCP/LCP, counted
   from activation). For Next.js it is the first frame after the new heading is in the DOM (a client-side swap has no
   FCP or LCP of its own). The `commit` column (activation vs. the DOM swap) is the like-for-like moment before the
   paint. Both include the 80 ms the finger is down.
7. **The early tap** clicks the menu as soon as the button exists, on slow 4G. In Next.js that is before React has
   hydrated: 0 of 10 opened the menu. The real-visit test taps later, so its INP doesn't show this.
8. **One server, one location.** The test machine and the browser are the same Mac; the network is emulated. Real
   visitors bring real distance, real phones and a CDN. The State of Web Vitals (field data, different sites) is in
   the article, not here.

## Results in full

Real visit, median / p75 (25 rounds):

```
page     build        LCP ms          INP ms        CLS             FCP ms        TTFB ms
home     wordpress  2340 / 2340     40 / 40         0.000 / 0.000   472 / 484       151 / 151
home     nextjs     2524 / 2540     40 / 40         0.000 / 0.000   588 / 588       151 / 151
home     astro      2340 / 2344     40 / 40         0.000 / 0.000   508 / 512       151 / 151
archive  wordpress  4172 / 4176     48 / 56         0.000 / 0.000   472 / 480       151 / 151
archive  nextjs     2972 / 2976     40 / 48         0.000 / 0.000   656 / 672       151 / 151
archive  astro      3112 / 3120     40 / 40         0.000 / 0.000   508 / 520       151 / 151
article  wordpress  1008 / 1008     40 / 40         0.000 / 0.000   472 / 480       151 / 151
article  nextjs     1712 / 1712     40 / 40         0.000 / 0.000   592 / 596       151 / 151
article  astro      1008 / 1008     40 / 40         0.000 / 0.000   524 / 524       151 / 151
archive  wordpress, plugin LCP detection off (10 rounds): LCP 3040 / 3044, INP 48 / 54
```

Next page, median / p75 ms (25 rounds):

```
step        build        commit/activ.  text           image          prerendered
toArticle   wordpress  88 / 88         145 / 149       145 / 149       25/25
toArticle   nextjs     105 / 106       111 / 111       113 / 116       0/25
toArticle   astro      88 / 88         141 / 146       141 / 146       25/25
toRelated   wordpress  84 / 85         138 / 144       138 / 144       25/25
toRelated   nextjs     94 / 95         99 / 101        103 / 106       0/25
toRelated   astro      83 / 84         133 / 135       165 / 168       25/25
```

Interactions, median ms (10 rounds; 0 = under 16 ms):

```
build      early  open  menu  filter search signup   CLS    errors
wordpress      40 10/10     48     48     40     40   0.000 0
nextjs          0  0/10     40     40     40     40   0.000 0
astro          48 10/10     44     40     40     44   0.000 0
```

Lighthouse, median of 5:

```
page     build      score  FCP   LCP   TBT   CLS    total KB  HTML  JS    CSS  img   font  req  JSreq
home     wordpress   100    780   1080      0  0.000       310   5.6    1.5   2.7    247    47    13     1
home     nextjs      100    903   1128      1  0.000       420   6.8  155.2   2.3    200    47    21     8
home     astro       100    930   1155      0  0.000       294   5.8    0.0   2.2    233    47    12     0
archive  wordpress   100    780   1080     22  0.000       317   6.6    1.5   2.7    247    47    13     1
archive  nextjs       99   1054   2179      2  0.000       459  22.2  174.0   2.3    200    47    25     9
archive  astro       100    901   1155      0  0.000       300   6.5    0.0   2.2    233    47    12     0
article  wordpress   100    752    901      0  0.000       129   6.5    1.5   2.7     59    47     8     1
article  nextjs      100    930   1080      2  0.000       302   6.7  174.0   2.3     49    47    18     9
article  astro       100    901   1051      0  0.000       122   5.5    0.0   2.2     55    47     7     0
```

Main-thread scripting in the first 5 s of one traced load (DevTools summary, `proof/screenshots/traces/*-load.jpg`):

```
           home   archive  article
wordpress  21 ms  18 ms    16 ms
nextjs    124 ms 136 ms   129 ms
astro      16 ms  16 ms    15 ms
```

Server time, median / p95 (200 requests on the machine itself): see [bench/raw/ttfb.log](bench/raw/ttfb.log).
WordPress page cache 0.6 / 0.7 ms, without it 13.6–16.0 / 14.2–16.3 ms; Next.js 0.7–1.1 / 0.9–1.3 ms; Astro 0.3 / 0.4 ms.

PageSpeed Insights (Google's servers, home, one run each, earlier the same day with the plugin's default
speculation): [bench/results/pagespeed-insights-2026-12-05.json](bench/results/pagespeed-insights-2026-12-05.json).
WordPress 100 (LCP 1.7 s), Next.js 99 (LCP 2.0 s, TBT 32 ms), Astro 99 (LCP 1.8 s).

Lighthouse before switching WordPress to full prerender (plugin default, Adaptive speculation):
[bench/results/lighthouse-wp-adaptive-speculation.json](bench/results/lighthouse-wp-adaptive-speculation.json).
