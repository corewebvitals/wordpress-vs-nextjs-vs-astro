// A real visit in Chrome, the same for every build: load, scroll, interact. Core Web Vitals measured by Google's
// web-vitals library (the same code most RUM tools use), so LCP, CLS and INP are counted the way CrUX counts them.
//
//   node bench/real-chrome.mjs https://your-host [runs]
//   node bench/real-chrome.mjs https://your-host --trace   one visit per page and build with a Chrome trace
//                                                          (screenshots on) into proof/traces/, for the record:
//                                                          tracing slows the page down, so no numbers from these
//   node bench/real-chrome.mjs https://your-host --trace-load   the same, the trace covering the first 5 s (the load)
//
// A visible Chrome window (not headless). Every load: phone viewport (390x844, DPR 3), CPU 4x slower, Lighthouse's "slow 4G" (150 ms round trip,
// 1.6 Mbit/s down) as one line shared by the page and its prerenders (see LINE below), empty cache. Per run the three builds go in random order. Per build and run, three pages:
//   home     scroll down to the bottom and back up with the mouse wheel, open and close the menu,
//            open the first FAQ question, fill in and submit the newsletter form
//   archive  tap "Gear", tap "All", type "rain" in the search box
//   article  scroll down to the end and back up, open the menu
// The visitor starts once the page is quiet (network idle for 1 s) plus 1.5 s; LCP stops at the first scroll or
// tap, as in a real visit. INP is the slowest interaction on the page
// (web-vitals' definition). CLS counts every shift that did not follow an interaction.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire('/opt/homebrew/lib/node_modules/');
const puppeteer = require('puppeteer');

const base = process.argv[2];
const trace = process.argv[3] === '--trace' || process.argv[3] === '--trace-load';
const traceLoad = process.argv[3] === '--trace-load'; // the trace stops when the page is loaded, before the visitor acts
const runs = trace ? 1 : Number(process.argv[3] || 25);
// ONLY=wordpress:archive limits the run to one build and page, OUT=file names the result (for a variant)
const [onlyBuild, onlyPage] = (process.env.ONLY || ':').split(':');
const builds = ['wordpress', 'nextjs', 'astro'].filter((b) => !onlyBuild || b === onlyBuild);
const webVitals = readFileSync(new URL('../node_modules/web-vitals/dist/web-vitals.attribution.iife.js', import.meta.url), 'utf8');

const COLLECT = `
  window.__cwv = {};
  const keep = (m) => { window.__cwv[m.name] = { value: m.value, target:
    m.attribution && (m.attribution.interactionTarget || m.attribution.largestShiftTarget || m.attribution.target || '') }; };
  webVitals.onLCP(keep, { reportAllChanges: true });
  webVitals.onCLS(keep, { reportAllChanges: true });
  webVitals.onINP(keep, { reportAllChanges: true, durationThreshold: 0 });
  webVitals.onFCP(keep);
  webVitals.onTTFB(keep);
`;

// LINE=shared (default): one slow line for the page and everything it prerenders, through bench/throttle-proxy.mjs
// (start it first); a fresh Chrome per visit, so the cache starts empty and the prerenders share it, as on a phone.
// LINE=devtools: Chrome's DevTools throttling, which gives every prerendered page a line of its own.
const LINE = process.env.LINE || 'shared';
const PROXY = process.env.PROXY || '127.0.0.1:8899';
const launch = () => puppeteer.launch({
  headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  // CHROME_FLAGS adds flags for a variant, e.g. CHROME_FLAGS=--disable-features=Prerender2 (no prerendering)
  args: [...(LINE === 'shared' ? [`--proxy-server=http://${PROXY}`] : []), ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(' ') : [])],
});
const slowNetwork = async (page) => {
  if (LINE === 'shared') return; // the proxy is the network
  await page.setCacheEnabled(false);
  await page.emulateNetworkConditions({ download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8, latency: 150 });
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function wheel(page, direction) {
  // Scroll like a person: steps of 300 px, a short pause between them, until the end of the page.
  for (let i = 0; i < 60; i++) {
    const before = await page.evaluate(() => scrollY);
    await page.mouse.wheel({ deltaY: direction * 300 });
    await wait(120);
    const after = await page.evaluate(() => scrollY);
    if (after === before) break;
  }
  await wait(300);
}

async function tap(page, selector) {
  await page.$eval(selector, (el) => el.scrollIntoView({ block: 'center' }));
  await wait(200);
  await page.click(selector);
  await wait(400);
}

const JOURNEYS = {
  // The shop (since 2026-12-06): what a shopper does on each page type.
  home: async (page) => {
    await wheel(page, 1);
    await wheel(page, -1);
    await tap(page, '[data-menu-open]');
    await tap(page, '#mobile-menu .overlay__close');
    await tap(page, '[data-add-to-cart]'); // first featured product without sizes: the mini-cart opens
    await page.keyboard.press('Escape'); await wait(400);
  },
  shop: async (page) => {
    await tap(page, '[data-add-to-cart]');
    await page.keyboard.press('Escape'); await wait(400);
    await wheel(page, 1);
    await wheel(page, -1);
  },
  product: async (page) => {
    await page.select('#size', await page.$eval('#size option:nth-child(3)', (o) => o.value));
    await wait(300);
    await tap(page, '[data-qty-step="1"]');
    await tap(page, 'form[data-buy-form] button[type="submit"]');
    await page.keyboard.press('Escape'); await wait(400);
    await wheel(page, 1);
    await wheel(page, -1);
  },
  post: async (page) => {
    await wheel(page, 1);
    await wheel(page, -1);
    await tap(page, '[data-menu-open]');
    await tap(page, '#mobile-menu .overlay__close');
  },
};
const PATHS = { home: '', shop: 'shop/', product: 'product/ridgeline-mid-boot/', post: 'journal/pace-the-climb/' };

async function visit(shared, build, pageName) {
  const browser = shared || (await launch()); // shared line: a fresh Chrome per visit
  const page = shared ? await browser.newPage() : (await browser.pages())[0];
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: false });
  // Throttling through Puppeteer's own DevTools connection: a second session would switch Chrome's speculation
  // rules off, and Puppeteer applies these settings to a prerendered page too.
  await page.emulateCPUThrottling(4);
  await slowNetwork(page);
  await page.evaluateOnNewDocument(webVitals + COLLECT);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  if (trace) await page.tracing.start({ path: `proof/traces/${build}-${pageName}${traceLoad ? '-load' : ''}.json`, screenshots: true });
  await page.goto(`${base}/${build}/${PATHS[pageName]}`, { waitUntil: 'load', timeout: 120000 });
  if (traceLoad) {
    // the load trace covers exactly the first 5 s of every page, so all of them open on the same range
    await page.waitForFunction(() => performance.now() >= 5000, { polling: 50 });
    await page.tracing.stop();
  }
  if (process.env.QUICK) {
    // QUICK=1: the load only. 6 s after load (LCP is final by then on this line), one tap on the menu for INP.
    await wait(6000);
    await Promise.race([(async () => { await tap(page, '[data-menu-open]'); await tap(page, '#mobile-menu .overlay__close'); })(), wait(5000)]).catch(() => {});
  } else {
  // A visitor looks before they scroll: wait until the page is quiet (lazy images in view loaded too), then 1.5 s.
  await page.waitForNetworkIdle({ idleTime: 1000, timeout: 20000 }).catch(() => {});
  await wait(1500);
  await JOURNEYS[pageName](page);
  }
  await wait(1000);
  // Hide the page, as a visitor leaving does: web-vitals reports its final values on visibilitychange.
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await wait(200);
  if (trace && !traceLoad) await page.tracing.stop();
  const m = await page.evaluate(() => window.__cwv);
  if (shared) await page.close(); else await browser.close();
  return {
    build, page: pageName,
    lcp: m.LCP?.value ?? null, cls: m.CLS?.value ?? 0, inp: m.INP?.value ?? null,
    fcp: m.FCP?.value ?? null, ttfb: m.TTFB?.value ?? null,
    inpTarget: m.INP?.target ?? '', clsTarget: m.CLS?.target ?? '', lcpTarget: m.LCP?.target ?? '',
    errors,
  };
}

const browser = LINE === 'shared' ? null : await launch();
const all = [];
mkdirSync(trace ? 'proof/traces' : 'bench/results', { recursive: true });
for (let i = 0; i < runs; i++) {
  for (const build of [...builds].sort(() => Math.random() - 0.5)) {
    for (const pageName of Object.keys(JOURNEYS).filter((p) => !onlyPage || p === onlyPage)) {
      const r = { run: i, ...(await visit(browser, build, pageName)) };
      all.push(r);
      console.log(JSON.stringify(r));
    }
  }
  writeFileSync(trace ? `proof/traces/metrics${traceLoad ? '-load' : ''}.json` : process.env.OUT || 'bench/results/real-chrome.json', JSON.stringify(all, null, 2) + '\n');
}
if (browser) await browser.close();

const pct = (a, p) => { const s = a.filter((v) => v !== null).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
console.log(`\nReal Chrome, ${runs} runs per page and build (phone, CPU 4x, slow 4G, line: ${LINE}). median / p75`);
console.log('page     build        LCP ms          INP ms        CLS             FCP ms        TTFB ms     errors');
for (const p of Object.keys(JOURNEYS)) for (const b of builds) {
  const rs = all.filter((r) => r.build === b && r.page === p);
  if (!rs.length) continue;
  const f = (k, d = 0) => `${pct(rs.map((r) => r[k]), 0.5).toFixed(d)} / ${pct(rs.map((r) => r[k]), 0.75).toFixed(d)}`.padEnd(15);
  console.log(p.padEnd(8), b.padEnd(10), f('lcp'), f('inp'), f('cls', 3), f('fcp'), f('ttfb'), rs.flatMap((r) => r.errors).length);
}
