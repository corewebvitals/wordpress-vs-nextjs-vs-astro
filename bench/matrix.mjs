// The measurement matrix (Arjen, 2026-12-06): LCP, INP and CLS per page type, for three device profiles and three
// ways of arriving, 6 rounds each, in a visible Chrome (never headless).
//
//   Profiles   desktop      1440x900, DPR 1, full CPU, no throttling
//              fast4g       390x844, DPR 3, CPU 4x slower, one shared line of 9 Mbit/s down, 1.5 up, 60 ms RTT
//              slow4g       390x844, DPR 3, CPU 4x slower, one shared line of 1.6 Mbit/s down, 0.75 up, 150 ms RTT
//              (the lines are bench/throttle-proxy.mjs: start one per mobile profile, see PROXIES below)
//   Arrivals   uncached     a fresh Chrome (empty cache), the URL typed in
//              cached       the same Chrome, a new tab, the same URL again (HTTP cache warm)
//              navigation   the same Chrome, a new tab on another page of the site, wait 3 s (the speculation rules
//                           may prerender; in Next.js next/link prefetches), then tap the link a visitor would tap to get here (search: open the
//                           header search, type the query, Enter)
//   Pages      home, shop, product, journal, post, search
//
// On every page: wait until it is quiet, then the interactions below (INP is the slowest of them), then hide the
// page so web-vitals reports its final values. LCP stops at the first interaction, as in a real visit.
//
//   node bench/throttle-proxy.mjs 8899 1.6 0.75 150 &
//   node bench/throttle-proxy.mjs 8898 9 1.5 60 &
//   node bench/matrix.mjs https://your-host [runs=6] [profiles=desktop,fast4g,slow4g]
//   ONLY=astro:post limits the builds/pages.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
const require = createRequire('/opt/homebrew/lib/node_modules/');
const puppeteer = require('puppeteer');

const base = process.argv[2];
const runs = Number(process.argv[3] || 6);
const profileNames = (process.argv[4] || 'desktop,fast4g,slow4g').split(',');
const [onlyBuild, onlyPage] = (process.env.ONLY || ':').split(':');
const BUILDS = ['wordpress', 'nextjs', 'astro'].filter((b) => !onlyBuild || b === onlyBuild);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const webVitals = readFileSync(new URL('../node_modules/web-vitals/dist/web-vitals.iife.js', import.meta.url), 'utf8');

// KERNEL_LINE=1: slow 4G is shaped in the macOS kernel (bench/kernel-line.sh), so the server or CDN sees the slow link;
// Chrome then goes direct, without QUIC (dummynet shapes UDP too, but HTTP/2 keeps the runs comparable).
const KERNEL = !!process.env.KERNEL_LINE;
const PROXIES = KERNEL ? { fast4g: '127.0.0.1:8898' } : { fast4g: '127.0.0.1:8898', slow4g: '127.0.0.1:8899' };
const PROFILES = {
  desktop: { viewport: { width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false }, cpu: 1 },
  fast4g: { viewport: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: false }, cpu: 4 },
  slow4g: { viewport: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: false }, cpu: 4 },
};

// Final values only, as a RUM tool reports them; safe to run twice in one document (a prerendered page gets it after
// activation: Puppeteer's new-document scripts don't reach prerenders; LCP, FCP and CLS are buffered entries).
// reportSoftNavs (Arjen, 2026-12-20: Next.js's client-side navigation is measured as what it is, a soft navigation):
// a next/link navigation reports as a page view of its own (Chrome's soft navigations, on by default since Chrome
// 159), in __soft, in order; the document's own page view stays in __cwv. finish() picks the right one.
const COLLECT = `
  (() => {
    if (window.__cwv) return; window.__cwv = {}; window.__soft = [];
    const keep = (m) => {
      if (m.navigationType === 'soft-navigation') {
        const u = new URL(m.navigationURL);
        let s = window.__soft.find((x) => x.id === m.navigationId);
        if (!s) { s = { id: m.navigationId, url: u.pathname + u.search }; window.__soft.push(s); }
        s[m.name] = m.value;
        return;
      }
      window.__cwv[m.name] = m.value; window.__cwv.navType = m.navigationType;
    };
    const o = { reportSoftNavs: true };
    webVitals.onLCP(keep, o); webVitals.onCLS(keep, o); webVitals.onFCP(keep, o); webVitals.onTTFB(keep, o);
    webVitals.onINP(keep, { ...o, durationThreshold: 0 });
  })();
`;

// Where each page type is, and how a visitor gets there from another page.
const PAGES = {
  home: { path: '', from: 'product/ridgeline-mid-boot/', link: 'a.logo' },
  shop: { path: 'shop/', from: '', link: '.hero a.btn--primary' },
  product: { path: 'product/ridgeline-mid-boot/', from: 'shop/', link: '.product-grid .product-card a' },
  journal: { path: 'journal/', from: '', link: '.hero a.btn:not(.btn--primary)' },
  post: { path: 'journal/read-contour-lines/', from: 'journal/', link: '.post-grid .post-card a' },
  search: { path: 'search/?q=boot', from: '', search: 'boot' },
};

async function tap(page, selector) {
  const el = await page.$(selector);
  if (!el) throw new Error(`no ${selector}`);
  await el.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await wait(250);
  const box = await el.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 30));
  await wait(150);
  await page.mouse.down(); await wait(60); await page.mouse.up();
}

// What a visitor does on each page; INP is the slowest of these.
async function interact(page, name, mobile) {
  if (mobile) { await tap(page, '[data-menu-open]'); await wait(500); await tap(page, '#mobile-menu .overlay__close'); await wait(500); }
  else { await tap(page, '#header-search-q'); await page.keyboard.type('ra', { delay: 120 }); await wait(400); }
  if (name === 'home' || name === 'shop') { await tap(page, '[data-add-to-cart]'); await wait(700); await page.keyboard.press('Escape'); }
  if (name === 'product') {
    await page.select('#size', await page.$eval('#size option:nth-child(3)', (o) => o.value));
    await tap(page, 'form[data-buy-form] button[type="submit"]'); await wait(700); await page.keyboard.press('Escape');
  }
  if (name === 'search') { await tap(page, '[data-search-form] input[name="q"]'); await page.keyboard.press('End'); await page.keyboard.type('s', { delay: 120 }); await wait(700); }
  await wait(400);
}

async function settle(page) {
  await page.waitForNetworkIdle({ idleTime: 600, timeout: 8000 }).catch(() => {});
  await wait(700);
}

// The page view of the page that was measured: the soft navigation to `target` when there was one (a next/link
// navigation), else the document's own. A soft navigation that follows on the same page (the search page rewriting
// its ?q= as the visitor types) still belongs to this page view: its INP and CLS count here, as before.
async function finish(page, target) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await wait(200);
  return page.evaluate((target) => {
    const soft = window.__soft || [];
    const at = target ? soft.findIndex((s) => s.url === target) : -1;
    const view = at >= 0 ? { ...soft[at], navType: 'soft-navigation' } : { ...window.__cwv };
    for (const s of soft.slice(at + 1)) {
      if (s.INP !== undefined) view.INP = Math.max(view.INP ?? 0, s.INP);
      if (s.CLS !== undefined) view.CLS = (view.CLS ?? 0) + s.CLS;
    }
    delete view.id; delete view.url;
    return { ...view, softNavs: soft.length, activationStart: Math.round(performance.getEntriesByType('navigation')[0]?.activationStart || 0), path: location.pathname };
  }, target || null);
}

async function newTab(browser, profile) {
  const page = await browser.newPage();
  await page.setViewport(profile.viewport);
  if (profile.cpu > 1) await page.emulateCPUThrottling(profile.cpu);
  await page.evaluateOnNewDocument(webVitals + COLLECT);
  return page;
}

async function measure(page, name, mobile, target) {
  await settle(page);
  await page.evaluate(webVitals + COLLECT); // no-op unless the page was prerendered
  await interact(page, name, mobile);
  return finish(page, target);
}

async function bundle(profileName, build, name) {
  const profile = PROFILES[profileName];
  const mobile = profile.viewport.isMobile;
  const proxy = PROXIES[profileName];
  const browser = await puppeteer.launch({
    headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: proxy ? [`--proxy-server=http://${proxy}`] : KERNEL && profileName === 'slow4g' ? ['--disable-quic'] : [],
  });
  const out = [];
  const url = (p) => `${base}/${build}/${p}`;
  const P = PAGES[name];
  try {
    const [first] = await browser.pages();
    // 1. uncached
    let page = await newTab(browser, profile); await first.close();
    await page.goto(url(P.path), { waitUntil: 'load', timeout: 90000 });
    out.push({ arrival: 'uncached', ...(await measure(page, name, mobile)) });
    // 2. cached: the same URL in a new tab
    let next = await newTab(browser, profile); await page.close(); page = next;
    await page.goto(url(P.path), { waitUntil: 'load', timeout: 90000 });
    out.push({ arrival: 'cached', ...(await measure(page, name, mobile)) });
    // 3. internal navigation: from another page, after 3 s (the speculation rules may prerender the target)
    next = await newTab(browser, profile); await page.close(); page = next;
    await page.goto(url(P.from), { waitUntil: 'load', timeout: 90000 });
    await settle(page);
    if (P.search) {
      // As a visitor searches: open the header search (phone: the search button), type, Enter. Focusing the field
      // prerenders /search/; the Enter comes 3 s after the focus, as the link taps come 3 s after the page settled.
      await tap(page, mobile ? '[data-search-toggle]' : '#header-search-q');
      await wait(300);
      await page.keyboard.type(P.search, { delay: 150 });
      await wait(2100);
      await page.keyboard.press('Enter');
    } else {
      await wait(3000);
      await tap(page, P.link);
    }
    // Poll instead of waitForFunction: when a prerendered page is activated its context is swapped in, which
    // makes a pending waitForFunction fail.
    const target = new URL(url(P.path)).pathname;
    for (let t = Date.now(); ; await wait(50)) {
      const state = await page.evaluate(() => location.pathname + '|' + document.readyState).catch(() => '');
      if (state === `${target}|complete`) break;
      if (Date.now() - t > 60000) throw new Error(`navigation to ${target} not complete: ${state}`);
    }
    out.push({ arrival: 'navigation', ...(await measure(page, name, mobile, new URL(url(P.path)).pathname + new URL(url(P.path)).search)) });
  } catch (e) {
    out.push({ arrival: 'error', error: e.message.slice(0, 200) });
  } finally {
    await browser.close().catch(() => {});
  }
  return out.map((r) => ({ profile: profileName, build, page: name, ...r }));
}

mkdirSync('bench/results', { recursive: true });
const OUT = process.env.OUT || 'bench/results/matrix.jsonl';
const pageNames = Object.keys(PAGES).filter((p) => !onlyPage || p === onlyPage);
// Round by round (Arjen: "round 1 over everything, then round 2"): every round covers all profiles, pages and builds,
// so the results after any round are complete, just with fewer runs.
for (let i = 0; i < runs; i++) {
  for (const profileName of profileNames) {
    for (const name of pageNames) {
      for (const build of [...BUILDS].sort(() => Math.random() - 0.5)) {
        for (const r of await bundle(profileName, build, name)) {
          const row = { run: i, ...r };
          appendFileSync(OUT, JSON.stringify(row) + '\n');
          console.log(JSON.stringify(row));
        }
      }
    }
  }
  console.log(`ROUND ${i + 1} DONE ${new Date().toTimeString().slice(0, 5)}`);
}
