# Measurements: how they were made and what could skew them

> **Earlier round.** This file describes the first measurement round of 5 December 2026 (a magazine, inline CSS and JS,
> no font preload, Tailscale Funnel). The shop as it is now, behind Cloudflare, and how its final numbers were
> measured are in the [README](README.md) ("How it was measured" and the table of result files).

Measured 5 December 2026 on a Mac mini (Apple M4), Chrome 158.0.8127.108, Puppeteer 24.37, Lighthouse 13.7. Every
browser test runs in a visible Chrome window (not headless), one test at a time, builds in random order per round.
Raw output per test in [bench/raw](bench/raw) (logs) and [bench/results](bench/results) (JSON, one row per run).

## The setup the numbers belong to

- One machine serves all three builds behind one Caddy, under one host name (`/wordpress/`, `/nextjs/`, `/astro/`),
  public through Tailscale Funnel. DNS, TLS, compression (zstd/gzip) and cache headers are the same for all three.
- WordPress 7.1.5 on SQLite and php-fpm, the Core Web Vitals plugin 8.0.0 for its page cache and its speculation
  rules (prerender, eager) only; its front-end optimisations are off, the theme does that work itself. Next.js 16.5 (`next start`, every page prerendered, ISR). Astro 7.4 (static files). Astro
  prints the same speculation rules as WordPress.
- All three offer the same image widths in `srcset`: 320 (300 in WordPress), 400, 480, 640, 768, 1024, 1280, 1536,
  2048. The hero a phone at DPR 3 picks is the 1280 one: 100 kB (WordPress, Astro) and 86 kB (Next.js) as AVIF.
- The phone: viewport 390x844 at DPR 3, CPU 4x slower (Puppeteer), and Lighthouse's "slow 4G" numbers for the
  network: 150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up, as **one line** shared by everything the browser loads
  (see below).

## The network: one shared line, not DevTools throttling

The usual way to throttle in a test script, `page.emulateNetworkConditions()` (and Lighthouse's "devtools" mode), is
Chrome's DevTools throttling. It works per page: **every prerendered page gets a slow line of its own**, so an eager
prerender of four pages costs the visible page nothing. And within a page it shares the bandwidth over all requests
at once, whatever their priority, so a few eager Medium-priority images slow down a High-priority LCP image.

A phone has one line. [bench/throttle-proxy.mjs](bench/throttle-proxy.mjs) is that line: Chrome runs with
`--proxy-server`, every HTTPS connection goes through it, and all bytes in each direction share one budget, packet
by packet, with the round trip split over both directions. Each visit gets a fresh Chrome, so the cache starts empty
and the page and its prerenders share it, as on a phone. `LINE=devtools` runs any script the old way.

What the switch changed, and the fixes it showed us (LCP median of 25 rounds, ms; `node bench/summary.mjs` on the
`real-chrome-*.json` files in [bench/results](bench/results)):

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

Files: `real-chrome-devtools-line`, `-shared-line-font-first`, `-shared-line-css-external`,
`-shared-line-font-preload` and `real-chrome.json`. The numbers in front of the bullets below are the fixes.

1. **DevTools throttling → one line.** Connection setup now crosses the slow line too (TTFB about 680 ms instead of
   151 ms), so first paint is later everywhere. The WordPress archive went from 4,172 to about 1,900 ms: under DevTools
   throttling the six eager card images (the plugin's LCP detection keeps every card that is in view on phone, tablet
   or desktop out of lazy loading) took bandwidth from the LCP image. On one line the server sends the LCP image first,
   because the browser asked for it first.
2. **Font before the LCP image.** On one line the server sends roughly in the order the browser asks: the bytes are in
   the socket buffers before any HTTP/2 priority can reorder them. So the order in `<head>` shows up in LCP. The
   WordPress plugin printed the LCP image preload before the font preload. Astro's `<Font preload>` and Next.js's
   `next/font` put the font first (React always orders font preloads before image preloads). Fixed in both: the LCP
   image preload first (Astro: `getImage()` in the layout; Next.js: `preload: false` on the font, `priority` on the
   hero), and the first archive card eager with `fetchpriority="high"`.
3. **The stylesheet behind the LCP image, and a missing width.** With the image preload first, Astro's 2 kB
   render-blocking stylesheet now queued behind the image and the font: first paint at 1.9 s (0.88 s once the CSS was
   inline; traces: the CSS file finished at 1,877 ms, after the 136 kB image). Fixed with `inlineStylesheets: 'always'`.
   WordPress loaded the plugin's combined stylesheet as a file too at that point, but asked for it about 20 ms before the image, so it
   arrives first. And Next.js offered a 1,280 px image where WordPress and Astro jumped from 1,024 to 1,536: at DPR 3 a
   phone picks 1,536 there (135 kB instead of 85–100 kB). All three now have the same widths.
4. **A preloaded font shares the line with the LCP image.** With the image preload first and the font preload after
   it, the server still sends both at once often enough: 19 of 25 WordPress and 10 of 25 Astro article visits
   landed at about 1.55 s instead of 1.2 s; Next.js (no font preload) at 1.24 s every time. The Astro article without the font
   preload, 25 rounds: 1,232 ms median, 1,244 ms p75, none slow
   ([real-chrome-astro-article-no-font-preload.json](bench/results/real-chrome-astro-article-no-font-preload.json)).
   With a fallback scaled to the font's metrics the later swap shifts nothing, so the preload bought nothing. Removed
   in all three.
5. **The plugin only for what a theme can't do.** Until here the WordPress plugin ran with its default settings, so it
   also combined the CSS into a file, deferred `site.js` and caught early taps to replay them once the script had run,
   and its LCP detection set which images load eagerly. A theme built right doesn't need any of that. Now the theme
   prints the head itself (LCP image preload, font faces and CSS inline) and puts `site.js` inline at the end of the
   body, as Astro does with the same file; the plugin only serves the page cache and prints the speculation rules.
   The WordPress archive went from 1,696 to 1,524 ms and its first paint from about 1,000 to 776 ms; the early tap now
   opens the menu at once (it waited about 0.76 s for the plugin's replay).

## The tests

| Test | Runs | What counts |
|---|---|---|
| Real visit, `bench/real-chrome.mjs` | 25 per page and build | LCP, CLS, INP, FCP, TTFB from `web-vitals` 6 (attribution build), final values on `visibilitychange` |
| Next page, `bench/navigation.mjs` | 25 per build, 2 steps | tap (pointerdown) to the new heading and hero painted |
| Interactions, `bench/interactions.mjs` | 10 per build | Event Timing per interaction, the early tap |
| Lighthouse, `bench/lighthouse.sh` | 5 per page and build | median; the report of the median run in `proof/lighthouse` |
| Server time, `bench/ttfb.sh` | 200 per URL | time to first byte on the machine itself, no network |
| Traces, `bench/real-chrome.mjs --trace(-load)` | 1 per page and build | for the screenshots only; tracing slows a page down |
| Speculation and DevTools, `bench/speculation-devtools-check.mjs` | 5 per mode | was the next page prerendered (`activationStart` > 0) |

## What could skew them, and which way

1. **The line is a model.** The proxy models bandwidth and round-trip time, not packet loss, TCP slow start on a
   real radio link, or a phone's radio waking up. Its own queue holds at most 32 kB per connection before it stops
   reading; behind that the server's socket buffers hold the rest, so once a response is written its order is fixed.
   That is how a real slow line behaves too (and why HTTP/2 priorities help less than you'd think), but the size of
   those buffers differs per server and network.
2. **Speculation rules and DevTools.** Chrome switches speculation rules off when a second DevTools session attaches
   to the page with `Network.enable`: 0 of 5 visits prerendered, against 5 of 5 without it
   ([speculation-devtools-check.log](bench/raw/speculation-devtools-check.log)). The scripts only use Puppeteer's own
   connection, and checked every run: `prerendered 25/25` for WordPress and Astro.
3. **When the visitor starts.** The real visit starts once the network has been quiet for 1 s (at most 20 s), plus
   1.5 s. With eager prerendering the network is rarely quiet on WordPress and Astro, so their visitor often starts
   later, when the prerenders are done. That can only lower their INP. INP was 40–56 ms everywhere, so it changes
   nothing that matters here, but it is not an identical timeline.
4. **Next page timing.** For a prerender the "on screen" time is its first paint after activation (FCP/LCP, counted
   from activation). For Next.js it is the first frame after the new heading is in the DOM (a client-side swap has no
   FCP or LCP of its own). The `commit` column (activation vs. the DOM swap) is the like-for-like moment before the
   paint. Both include the 80 ms the finger is down.
5. **The early tap** clicks the menu as soon as the button exists, during the load. WordPress and Astro have the same
   1.65 kB of script inline at the end of the page, so the handler is there as soon as the page is and the menu opens
   at once (10 of 10). Next.js: before React has hydrated the button has no handler and the tap is lost (0 of 10);
   hydration runs at 1.9–2.2 s, after LCP. INP doesn't see a lost tap. The real-visit test taps later, so its INP
   doesn't show any of this.
6. **Lighthouse throttles its own way.** It runs without the proxy, with its default simulated throttling. Its
   numbers are here for bytes and requests, not as the headline.
7. **One server, one location.** The test machine and the browser are the same Mac; the network is modelled. Real
   visitors bring real distance, real phones and a CDN. The State of Web Vitals (field data, different sites) is in
   the article, not here.

## Results in full

Real visit, median / p75 (25 rounds, `bench/results/real-chrome.json`):

```
page     build        LCP ms          INP ms        CLS             FCP ms        TTFB ms     errors
home     wordpress  1520 / 1544     40 / 40         0.000 / 0.000   776 / 784       676 / 684       0
home     nextjs     1524 / 1548     40 / 40         0.000 / 0.000   988 / 1004      685 / 689       0
home     astro      1572 / 1580     40 / 40         0.000 / 0.000   812 / 824       677 / 688       0
archive  wordpress  1524 / 1552     48 / 48         0.000 / 0.000   776 / 788       675 / 683       0
archive  nextjs     1632 / 1652     40 / 40         0.000 / 0.000   1068 / 1108     672 / 679       0
archive  astro      1576 / 1588     48 / 56         0.000 / 0.000   808 / 820       679 / 684       0
article  wordpress  1224 / 1232     40 / 40         0.000 / 0.000   772 / 784       679 / 686       0
article  nextjs     1244 / 1268     40 / 40         0.000 / 0.000   996 / 1024      685 / 690       0
article  astro      1236 / 1248     40 / 40         0.000 / 0.000   804 / 820       679 / 688       0
```

Next page, median / p75 ms (25 rounds):

```
step        build        commit/activ.  text           image          prerendered
toArticle   wordpress  87 / 88         138 / 145       138 / 145       25/25 frame 0
toArticle   nextjs     105 / 107       111 / 113       115 / 116       0/25 frame 0
toArticle   astro      87 / 88         142 / 145       142 / 145       25/25 frame 0
toRelated   wordpress  84 / 84         135 / 137       135 / 137       25/25 frame 0
toRelated   nextjs     94 / 95         98 / 99         104 / 106       0/25 frame 0
toRelated   astro      84 / 85         133 / 134       133 / 134       25/25 frame 0
```

Interactions, median ms (10 rounds; 0 = under 16 ms; `wait` = tap to menu open for the early tap):

```
build      early  wait  open  menu  filter search signup   CLS    errors
wordpress      40     0 10/10     44     48     40     40   0.000 0
nextjs          0     -  0/10     40     44     40     40   0.000 0
astro          40     0 10/10     48     32     40     40   0.000 0
```

Lighthouse, median of 5 (its own simulated throttling, not the shared line):

```
page     build      runs score  FCP   LCP   TBT   CLS    total KB  HTML  JS    CSS  img   font  req  JSreq
home     wordpress     5   100    752   1126      0  0.000       309   7.5    0.0   0.0    247    47    11     0
home     nextjs        5   100    904   1230      2  0.000       420   6.7  155.2   2.3    200    47    21     8
home     astro         5   100    752   1126      0  0.000       296   8.0    0.0   0.0    233    47    11     0
archive  wordpress     5   100    751   1126      0  0.000       317   7.6    0.0   0.0    247    47    11     0
archive  nextjs        5    99   1080   2253      3  0.000       459  22.1  174.1   2.3    200    47    25     9
archive  astro         5   100    780   1155      0  0.000       305   9.0    0.0   0.0    233    47    11     0
article  wordpress     5   100    751   1051      0  0.000       129   7.6    0.0   0.0     59    47     6     0
article  nextjs        5   100    902   1652      2  0.000       302   6.7  174.1   2.3     49    47    18     9
article  astro         5   100    752   1051      0  0.000       127   7.6    0.0   0.0     55    47     6     0
```

Main-thread tasks over 5 ms in the first 5 s of one traced load (`proof/traces/*-load.json`; start ms / duration ms):

```
wordpress-home     LCP  1495  sum   77 ms  641/19 670/28 700/7 707/11 1687/12
wordpress-archive  LCP  1431  sum   65 ms  607/20 640/26 672/9 1644/10
wordpress-article  LCP  1180  sum   73 ms  651/21 690/25 722/5 727/10 1463/12
nextjs-home        LCP  1511  sum  158 ms  627/19 666/7 840/32 2104/41 2171/8 2181/7 2188/6 2195/7 2203/9 2218/7 3392/15
nextjs-archive     LCP  1517  sum  163 ms  619/19 943/33 2168/46 2215/8 2225/7 2232/6 2334/6 2340/10 2352/5 2357/6 3843/11 3860/6
nextjs-article     LCP  1153  sum  143 ms  608/19 867/31 1910/53 1964/5 1970/6 1975/5 1981/5 1987/7 2173/12
astro-home         LCP  1505  sum   79 ms  636/19 699/9 707/32 740/6 1713/13
astro-archive      LCP  1505  sum   78 ms  627/20 697/9 706/33 739/6 1710/10
astro-article      LCP  1181  sum   72 ms  627/18 690/7 697/20 717/14 1461/13
```

Server time, median / p95 (200 requests on the machine itself): see [bench/raw/ttfb.log](bench/raw/ttfb.log).
WordPress page cache 0.5–0.6 / 0.6 ms, without it 14.0–17.1 / 14.3–17.5 ms; Next.js 0.7–1.0 / 0.8–1.2 ms; Astro
0.3–0.4 / 0.4–0.5 ms.

Scripting on the main thread in the first 5 s of the same traces, from the DevTools summary
([proof/screenshots/traces](proof/screenshots/traces)): WordPress 14 / 17 / 17 ms (home / archive / article), Astro
14 / 18 / 14 ms, Next.js 123 / 146 / 126 ms.

Earlier runs, kept for the comparison above: `*-devtools-line` (DevTools throttling), `*-shared-line-font-first`
(one line, font preload before the LCP image in Astro and Next.js), `*-shared-line-css-external` (Astro's stylesheet
as a file, no 1,280 px width in WordPress and Astro), `*-shared-line-font-preload` (CSS inline everywhere, the font
preloaded in WordPress and Astro, the plugin's front-end optimisations on), in [bench/results](bench/results) and
[bench/raw](bench/raw). `real-chrome-astro-article-no-font-preload.json`: the Astro article without the font
preload, before the change went into all three.
`real-chrome-wp-archive-lcp-auto-off.json`: the WordPress archive with the plugin's LCP detection off, under DevTools
throttling (10 rounds, 3,040 ms instead of 4,172 ms).

PageSpeed Insights (Google's servers, home, one run each, earlier the same day with the plugin's default
speculation, before the fixes): [bench/results/pagespeed-insights-2026-12-05.json](bench/results/pagespeed-insights-2026-12-05.json).
WordPress 100 (LCP 1.7 s), Next.js 99 (LCP 2.0 s, TBT 32 ms), Astro 99 (LCP 1.8 s).

Lighthouse before switching WordPress to full prerender (plugin default, Adaptive speculation):
[bench/results/lighthouse-wp-adaptive-speculation.json](bench/results/lighthouse-wp-adaptive-speculation.json).
