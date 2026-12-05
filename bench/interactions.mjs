// Lab test of the interactions in all three builds: does each one work, and how long does it take
// from tap to next paint (Event Timing, the same data INP is built from)?
// A visible Chrome window, phone viewport, CPU slowed down 4x, no tracing (tracing inflates the page's own work).
//
//   node bench/interactions.mjs https://your-host [runs]
//
// Per run and build, in random order:
//   early   tap the menu button as soon as it is in the page (while the page is still starting up)
//   menu    tap the menu button after the page has loaded
//   filter  tap the "Gear" filter on /articles/
//   search  type "rain" in the search box (4 key presses, the slowest one counts)
//   signup  submit the newsletter form with a valid address
// It also records CLS and every JavaScript error, and checks that each interaction did its job.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire('/opt/homebrew/lib/node_modules/');
const puppeteer = require('puppeteer');

const base = process.argv[2];
const runs = Number(process.argv[3] || 10);
const builds = ['wordpress', 'nextjs', 'astro'];

// Collects Event Timing entries (worst duration per interaction) and layout shifts.
const OBSERVER = () => {
  window.__fn = { events: [], cls: 0 };
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (e.interactionId) window.__fn.events.push({ id: e.interactionId, name: e.name, d: e.duration });
  }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__fn.cls += e.value;
  }).observe({ type: 'layout-shift', buffered: true });
  // For the early tap: when did the first real tap happen, and when did the menu actually open?
  addEventListener('click', (e) => { if (e.isTrusted && !window.__fn.tap) window.__fn.tap = performance.now(); }, true);
  new MutationObserver(() => {
    if (!window.__fn.open && document.body && document.body.classList.contains('nav-open')) window.__fn.open = performance.now();
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
};

const worstSince = (page, since) =>
  page.evaluate((since) => {
    const byId = {};
    for (const e of window.__fn.events.slice(since)) byId[e.id] = Math.max(byId[e.id] || 0, e.d);
    const v = Object.values(byId);
    return v.length ? Math.max(...v) : 0; // 0 = under the 16 ms reporting threshold
  }, since);
const mark = (page) => page.evaluate(() => window.__fn.events.length);
const settle = (ms = 400) => new Promise((r) => setTimeout(r, ms));

// LINE=shared (default): the early tap runs in a second Chrome behind bench/throttle-proxy.mjs (one slow line for
// the page and its prerenders); LINE=devtools: Chrome's DevTools throttling (a line per prerendered page).
const LINE = process.env.LINE || 'shared';
const PROXY = process.env.PROXY || '127.0.0.1:8899';
let slowBrowser = null;

async function newPage(browser, slow = false) {
  const page = await (slow && LINE === 'shared' ? slowBrowser : browser).newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: false });
  // Puppeteer's own DevTools connection (a second session would switch the speculation rules off)
  await page.emulateCPUThrottling(4);
  await page.setCacheEnabled(false);
  if (slow && LINE === 'devtools') {
    // Lighthouse's "slow 4G": 150 ms round trip, 1.6 Mbit/s down
    await page.emulateNetworkConditions({ download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8, latency: 150 });
  }
  await page.evaluateOnNewDocument(OBSERVER);
  page.__errors = [];
  page.on('pageerror', (e) => page.__errors.push(e.message));
  return page;
}

async function runBuild(browser, build) {
  const r = { build };
  // early: tap the menu as soon as the button exists, on a slow network
  {
    const page = await newPage(browser, true);
    const nav = page.goto(`${base}/${build}/`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForSelector('.menu-toggle', { timeout: 30000 });
    await page.click('.menu-toggle');
    await nav;
    await settle(1500);
    r.early = await worstSince(page, 0);
    r.earlyOpen = await page.evaluate(() => document.body.classList.contains('nav-open'));
    r.earlyWait = await page.evaluate(() => (window.__fn.open ? Math.round(window.__fn.open - window.__fn.tap) : null)); // tap -> menu open
    r.cls = await page.evaluate(() => window.__fn.cls);
    r.errors = [...page.__errors];
    await page.close();
  }
  // menu + signup on the home page, after load
  {
    const page = await newPage(browser);
    await page.goto(`${base}/${build}/`, { waitUntil: 'load', timeout: 90000 });
    await settle(1500);
    let m = await mark(page);
    await page.click('.menu-toggle');
    await settle();
    r.menu = await worstSince(page, m);
    r.menuOpen = await page.evaluate(() => document.body.classList.contains('nav-open'));
    await page.type('#email', 'walker@example.com');
    m = await mark(page);
    await page.click('.signup button');
    await settle();
    r.signup = await worstSince(page, m);
    r.signupMsg = await page.$eval('.signup-msg', (e) => e.textContent.trim());
    r.errors.push(...page.__errors);
    await page.close();
  }
  // filter + search on the archive
  {
    const page = await newPage(browser);
    await page.goto(`${base}/${build}/articles/`, { waitUntil: 'load', timeout: 90000 });
    await settle(1500);
    let m = await mark(page);
    await page.click('button[data-filter="gear"]');
    await settle();
    r.filter = await worstSince(page, m);
    r.filterCount = await page.$eval('.count', (e) => e.textContent.trim());
    await page.click('button[data-filter="all"]');
    await settle();
    m = await mark(page);
    await page.type('input[type="search"]', 'rain', { delay: 120 });
    await settle();
    r.search = await worstSince(page, m);
    r.searchCount = await page.$eval('.count', (e) => e.textContent.trim());
    r.errors.push(...page.__errors);
    await page.close();
  }
  return r;
}

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await puppeteer.launch({ headless: false, executablePath: CHROME });
if (LINE === 'shared') slowBrowser = await puppeteer.launch({ headless: false, executablePath: CHROME, args: [`--proxy-server=http://${PROXY}`] });
const all = [];
for (let i = 0; i < runs; i++) {
  const order = [...builds].sort(() => Math.random() - 0.5);
  for (const b of order) {
    const r = await runBuild(browser, b);
    r.run = i;
    all.push(r);
    console.log(JSON.stringify(r));
  }
}
await browser.close();
if (slowBrowser) await slowBrowser.close();

mkdirSync('bench/results', { recursive: true });
writeFileSync('bench/results/interactions.json', JSON.stringify(all, null, 2) + '\n');

const median = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
console.log('\nmedian ms (0 = under 16 ms), CPU 4x slower, ' + runs + ' runs');
console.log('build      early  wait  open  menu  filter search signup   CLS    errors');
for (const b of builds) {
  const rs = all.filter((r) => r.build === b);
  const f = (k) => String(Math.round(median(rs.map((r) => r[k])))).padStart(6);
  const waits = rs.map((r) => r.earlyWait).filter((v) => v !== null);
  console.log(b.padEnd(10), f('early'), String(waits.length ? Math.round(median(waits)) : '-').padStart(5), `${rs.filter((r) => r.earlyOpen).length}/${rs.length}`.padStart(5), f('menu'), f('filter'), f('search'), f('signup'), median(rs.map((r) => r.cls)).toFixed(3).padStart(7), rs.flatMap((r) => r.errors).length);
}
