// What a RUM tool sees from one whole visit, not just the landing page. web-vitals 6 with reportSoftNavs: true on
// every document, so a Next.js client-side navigation reports as a page view of its own (Chrome's soft navigations),
// a prerendered page reports from its activation, and a page restored from the back/forward cache reports again.
//
// One visit, in a visible Chrome window (not headless), a fresh browser per visit (empty cache), one slow line:
//   1. home page (empty cache)                   tap the menu open and closed, scroll
//   2. tap the featured article                  same
//   3. tap the first related article             same
//   4. back (the browser's back button, to the article)   same
//   5. a return visit: a new tab on the home page, the HTTP cache from steps 1-4 still there   same
// Every web-vitals report of every document goes to the console and is collected here, with its navigation type
// (navigate, prerender, soft-navigation, back-forward-cache, ...) and the URL it belongs to.
//
//   node bench/throttle-proxy.mjs &   (the shared line)
//   node bench/visit-rum.mjs https://your-host [runs]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire('/opt/homebrew/lib/node_modules/');
const puppeteer = require('puppeteer');

const base = process.argv[2];
const runs = Number(process.argv[3] || 25);
const builds = ['wordpress', 'nextjs', 'astro'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const webVitals = readFileSync(new URL('../node_modules/web-vitals/dist/web-vitals.iife.js', import.meta.url), 'utf8');

// In every new document, before the page's own code. Final values only (no reportAllChanges): what a RUM tool sends.
// Reports go to localStorage (same origin, written at once, so nothing is lost when a page goes away or is restored
// from the back/forward cache); the script reads them all from the last tab. Safe to run twice in one document.
const COLLECT = `
  (() => {
    if (window.__rumOn) return; window.__rumOn = true;
    const tab = window.__rumTab || 'visit';
    const send = (m) => {
      const all = JSON.parse(localStorage.getItem('rum') || '[]');
      all.push({ tab, name: m.name, value: m.value, navType: m.navigationType, id: m.id,
        url: m.navigationURL ? new URL(m.navigationURL).pathname : location.pathname });
      localStorage.setItem('rum', JSON.stringify(all));
    };
    const o = { reportSoftNavs: true };
    webVitals.onLCP(send, o); webVitals.onCLS(send, o); webVitals.onINP(send, { ...o, durationThreshold: 0 });
    webVitals.onFCP(send, o); webVitals.onTTFB(send, o);
  })();
`;

const PROXY = process.env.PROXY || '127.0.0.1:8899';
const launch = () => puppeteer.launch({
  headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: [`--proxy-server=http://${PROXY}`],
});

async function setup(page, tag) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: false });
  await page.evaluateOnNewDocument(`window.__rumTab = '${tag}';` + webVitals + COLLECT);
  await page.emulateCPUThrottling(4);
}

// Puppeteer's new-document scripts reach normal page loads; a prerender gets the script in go(), below.

// page.evaluate can hang on a page restored from the back/forward cache (Puppeteer doesn't see its context again),
// so everything after "back" uses input only, and every evaluate has a time limit.
const ev = (page, fn, arg, ms = 3000) => Promise.race([page.evaluate(fn, arg), wait(ms).then(() => null)]).catch(() => null);
let menuAt = null; // where the menu button is with the page scrolled to the top (the same in all builds)

async function tapAt(page, [x, y]) {
  await page.mouse.move(x, y);
  await page.mouse.down(); await wait(80); await page.mouse.up();
}

async function tap(page, selector) {
  const el = await page.$(selector);
  if (!el) return false;
  await el.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await wait(300);
  const box = await el.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 40));
  await page.mouse.down(); await wait(80); await page.mouse.up();
  return true;
}

// What a visitor does on each page: look, open and close the menu, scroll down and back up a bit.
async function onPage(page) {
  await wait(2500);
  await page.mouse.move(195, 500);
  await page.mouse.wheel({ deltaY: -20000 }); await wait(600);
  menuAt ??= await ev(page, () => { const r = document.querySelector('.menu-toggle').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await tapAt(page, menuAt); await wait(600);
  await tapAt(page, menuAt); await wait(600);
  await page.mouse.wheel({ deltaY: 600 }); await wait(500);
  await page.mouse.wheel({ deltaY: -600 }); await wait(800);
}

async function waitForPath(page, path, ms = 60000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await page.evaluate(() => location.pathname + '|' + document.readyState)) === `${path}|complete`) return true; } catch {}
    await wait(50);
  }
  return false;
}

// Puppeteer's new-document scripts don't reach a prerendered page, so after a tap the script goes in once the new
// page is there (a no-op in a document that has it). LCP, FCP and CLS come from the browser's buffered entries,
// counted from activation by web-vitals; INP only needs the taps that follow.
async function go(page, selector) {
  const href = await page.$eval(selector, (a) => new URL(a.href).pathname);
  await tap(page, selector);
  const ok = await waitForPath(page, href);
  await ev(page, webVitals + COLLECT + ';true', undefined, 5000);
  return ok;
}

const hide = (page) => ev(page, () => {
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
});

async function visit(build) {
  menuAt = null;
  const browser = await launch();
  const [page] = await browser.pages();
  await setup(page, 'visit');
  const errors = [];
  await page.goto(`${base}/${build}/`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForNetworkIdle({ idleTime: 1000, timeout: 20000 }).catch(() => {});
  await onPage(page);
  const article = await page.$eval('.feature a', (a) => new URL(a.href).pathname);
  if (!(await go(page, '.feature a'))) errors.push('article');
  await onPage(page);
  const related = await page.$eval('.related .card a', (a) => new URL(a.href).pathname);
  if (!(await go(page, '.related .card a'))) errors.push('related');
  await onPage(page);
  await hide(page); await wait(300); // the related page goes into the back/forward cache: flush its INP and CLS first
  await page.goBack({ timeout: 15000 }).catch(() => {});
  await wait(500);
  await onPage(page);
  await hide(page); await wait(300); // may not reach a restored page: closing the tab below hides it for real
  // A return visit: a new tab, same browser (warm HTTP cache), the home page again.
  const page2 = await browser.newPage();
  await setup(page2, 'return');
  await page.close();
  await page2.goto(`${base}/${build}/`, { waitUntil: 'load', timeout: 120000 });
  await onPage(page2);
  await hide(page2); await wait(500);
  const reports = JSON.parse((await ev(page2, () => localStorage.getItem('rum'))) || '[]');
  await browser.close();
  const home = `/${build}/`;
  for (const m of reports) m.page = m.tab === 'return' ? 'return home' : m.url === home ? 'home' : m.url === article ? 'article' : m.url === related ? 'related' : m.url;
  return { build, errors, reports };
}

const all = [];
mkdirSync('bench/results', { recursive: true });
for (let i = 0; i < runs; i++) {
  for (const build of [...builds].sort(() => Math.random() - 0.5)) {
    const r = { run: i, ...(await visit(build)) };
    all.push(r);
    console.log(JSON.stringify({ run: i, build, errors: r.errors, reports: r.reports.length }));
  }
  writeFileSync(process.env.OUT || 'bench/results/visit-rum.json', JSON.stringify(all, null, 2) + '\n');
}

// Per build: one row per page view a RUM tool records (url + navigation type), median of the final values.
const pct = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
const f = (v, d = 0) => (Number.isFinite(v) ? v.toFixed(d) : '-');
console.log(`\nWhat RUM sees from one visit, ${runs} visits per build (phone, CPU 4x, slow 4G as one line). median`);
console.log('build      page         nav type             LCPs   LCP    FCP    TTFB   INP    CLS');
for (const b of builds) {
  const rows = new Map();
  for (const r of all.filter((x) => x.build === b)) for (const m of r.reports) {
    const k = `${m.page}|${m.navType}`;
    if (!rows.has(k)) rows.set(k, { page: m.page, navType: m.navType, v: {} });
    (rows.get(k).v[m.name] ||= []).push(m.value);
  }
  const order = ['home', 'article', 'related', 'return home'];
  for (const row of [...rows.values()].sort((x, y) => order.indexOf(x.page) - order.indexOf(y.page))) {
    const med = (n, d) => f(pct(row.v[n] || [], 0.5), d);
    console.log(b.padEnd(10), row.page.padEnd(12), row.navType.padEnd(20), String(row.v.LCP?.length ?? 0).padEnd(6),
      med('LCP').padEnd(6), med('FCP').padEnd(6), med('TTFB').padEnd(6), med('INP').padEnd(6), med('CLS', 3));
  }
}
