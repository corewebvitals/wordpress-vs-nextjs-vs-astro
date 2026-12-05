// The next page: how long from a click on a link until that page's content is on screen?
// The same visit in every build, in a visible Chrome window (not headless), a fresh browser per visit (empty cache):
//   1. open the home page, stay 3 s, scroll the featured article into view, look 1.5 s, tap it
//   2. on that article, stay 3 s, scroll the first related article into view, look 1.5 s, tap it
// Phone viewport, CPU 4x slower, Lighthouse's "slow 4G". The browser cache stays on during the visit, as for a
// real visitor (CSS, JS and fonts from the first page are reused).
//
// Throttling goes through Puppeteer's own DevTools connection, which Puppeteer also applies to a prerendered page
// (registerSpeculativeSession), so a prerender gets the same slow network and CPU. Never open a second DevTools
// session on the page: Chrome then turns speculation rules off and nothing is prerendered.
//
// Measured from the click (pointerdown, its hardware timestamp) to:
//   commit the new page is in place: a prerender activated (WordPress, Astro) or the swap in the DOM (Next.js),
//          before its first frame; the fairest like-for-like number between a prerender and a client-side swap
//   text   the new page's heading painted
//   image  the new page's hero image painted (the LCP element of an article)
// WordPress and Astro do a normal page load, possibly from a prerender made by the speculation rules: the times
// come from the browser's own paint entries (FCP and LCP), counted from activation for a prerendered page (a
// prerender has painted already; its first frame after activation can't be timed from Puppeteer, so it gets
// activation, at most one frame in its favour).
// Next.js swaps the page in place (a client-side navigation, which has no FCP or LCP of its own): the times are
// taken when the new heading, and the new hero image (loaded and decoded), are in the page, after the next frame.
//
//   node bench/navigation.mjs https://your-host [runs]
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire('/opt/homebrew/lib/node_modules/');
const puppeteer = require('puppeteer');

const base = process.argv[2];
const runs = Number(process.argv[3] || 25);
const builds = ['wordpress', 'nextjs', 'astro'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Installed in the current page right before the click.
function arm({ selector, soft }) {
  const link = document.querySelector(selector);
  const target = new URL(link.href).pathname;
  const title = link.querySelector('h2, h3').textContent.trim();
  // Stop the watcher of a previous click: in Next.js the document stays the same between pages.
  (window.__navStop || []).forEach((stop) => stop());
  window.__navStop = [];
  window.__nav = { target, title, click: null, text: null, image: null };
  const nav = window.__nav;
  const down = (e) => { if (e.isTrusted && !nav.click) nav.click = performance.timeOrigin + e.timeStamp; };
  addEventListener('pointerdown', down, true);
  window.__navStop.push(() => removeEventListener('pointerdown', down, true));
  if (!soft) return target;
  // Client-side navigation: watch the page change in place.
  const afterFrame = (key) => requestAnimationFrame(() => setTimeout(() => { nav[key] ??= performance.timeOrigin + performance.now(); }, 0));
  let imgWaiting = false;
  const check = () => {
    if (location.pathname !== target) return;
    const h1 = document.querySelector('h1');
    if (h1 && h1.textContent.trim() === title && !nav.commit) { nav.commit = performance.timeOrigin + performance.now(); afterFrame('text'); }
    const img = document.querySelector('.post-hero img');
    if (img && h1 && h1.textContent.trim() === title && !imgWaiting) {
      imgWaiting = true;
      const done = () => img.decode().catch(() => {}).then(() => afterFrame('image'));
      img.complete && img.naturalWidth ? done() : img.addEventListener('load', done, { once: true });
    }
  };
  const mo = new MutationObserver(check);
  mo.observe(document, { subtree: true, childList: true, characterData: true });
  const iv = setInterval(check, 16);
  window.__navStop.push(() => mo.disconnect(), () => clearInterval(iv));
  return target;
}

// In every new document (also a prerender, if Puppeteer reaches it): the first frame after a prerendered page is
// activated, measured the same way as the Next.js swap (next frame, then a task).
const SHOWN = () => {
  if (!document.prerendering) return;
  document.addEventListener('prerenderingchange', () => requestAnimationFrame(() => setTimeout(() => {
    window.__shown = performance.timeOrigin + performance.now();
  }, 0)), { once: true });
};

// Read in the new document after a normal (or prerendered) page load.
async function readHard() {
  const nav = performance.getEntriesByType('navigation')[0];
  const act = nav.activationStart || 0;
  const lcp = await new Promise((resolve) => {
    new PerformanceObserver((l) => { const e = l.getEntries(); resolve(e[e.length - 1]); }).observe({ type: 'largest-contentful-paint', buffered: true });
    setTimeout(() => resolve(null), 3000);
  });
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  return {
    origin: performance.timeOrigin, act, prerendered: act > 0,
    // prerendered: painted before activation, on screen at the first frame after it (activation if not measured)
    shown: window.__shown ?? null,
    text: fcp ? performance.timeOrigin + Math.max(fcp.startTime, act) : null,
    image: lcp ? performance.timeOrigin + Math.max(lcp.renderTime || lcp.startTime, act) : null,
    lcpIsHero: !!(lcp && lcp.element && lcp.element.closest('.post-hero')),
  };
}

async function waitForPath(page, path, ms = 60000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await page.evaluate(() => location.pathname + '|' + document.readyState)) === `${path}|complete`) return true;
    } catch { /* the old document is going away */ }
    await wait(50);
  }
  return false;
}

async function step(page, build, selector) {
  const soft = build === 'nextjs';
  await page.$eval(selector, (el) => el.scrollIntoView({ block: 'center' }));
  const target = await page.evaluate(arm, { selector, soft });
  // the visitor looks for 1.5 s, then taps; the tap time is read before the old page can go away
  await wait(1500);
  const box = await (await page.$(selector)).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 60));
  await page.mouse.down();
  const click = await page.evaluate(() => window.__nav.click).catch(() => null);
  await wait(80);
  await page.mouse.up();
  if (!(await waitForPath(page, target))) return { error: 'timeout' };
  await wait(2500); // let the hero image arrive and LCP settle
  if (soft) {
    const n = await page.evaluate(() => window.__nav);
    // commit: the new page is in the DOM (no frame yet), the moment comparable to a prerender's activation
    return { soft, prerendered: false, commit: n.commit - n.click, text: n.text - n.click, image: n.image - n.click };
  }
  const h = await page.evaluate(readHard);
  const shown = h.prerendered && h.shown ? h.shown : null;
  return {
    soft, prerendered: h.prerendered, shownFromFrame: !!shown,
    commit: h.act ? h.origin + h.act - click : null, // activation of a prerender
    text: Math.max(h.text, shown ?? 0) - click, image: Math.max(h.image, shown ?? 0) - click, lcpIsHero: h.lcpIsHero,
  };
}

// LINE=shared (default): one slow line for the page and everything it prerenders, through bench/throttle-proxy.mjs
// (start it first); a fresh Chrome per visit, so the cache starts empty and the prerenders share it, as on a phone.
// LINE=devtools: Chrome's DevTools throttling, which gives every prerendered page a line of its own.
const LINE = process.env.LINE || 'shared';
const PROXY = process.env.PROXY || '127.0.0.1:8899';
const launch = () => puppeteer.launch({
  headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: LINE === 'shared' ? [`--proxy-server=http://${PROXY}`] : [],
});
const slowNetwork = async (page) => {
  if (LINE === 'shared') return; // the proxy is the network
  await page.setCacheEnabled(false);
  await page.emulateNetworkConditions({ download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8, latency: 150 });
};

async function visit(build) {
  const browser = await launch(); // a new profile: empty cache, nothing prerendered yet
  const [page] = await browser.pages();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: false });
  await page.evaluateOnNewDocument(SHOWN);
  await page.emulateCPUThrottling(4);
  await slowNetwork(page);
  await page.goto(`${base}/${build}/`, { waitUntil: 'load', timeout: 120000 });
  await wait(3000);
  const toArticle = await step(page, build, '.feature a');
  await wait(3000);
  const toRelated = await step(page, build, '.related .card a');
  await browser.close();
  return { build, toArticle, toRelated };
}

const all = [];
mkdirSync('bench/results', { recursive: true });
for (let i = 0; i < runs; i++) {
  for (const build of [...builds].sort(() => Math.random() - 0.5)) {
    const r = { run: i, ...(await visit(build)) };
    all.push(r);
    console.log(JSON.stringify(r));
  }
  writeFileSync(process.env.OUT || 'bench/results/navigation.json', JSON.stringify(all, null, 2) + '\n');
}

const pct = (a, p) => { const s = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
console.log(`\nClick to next page on screen, ${runs} runs per build (phone, CPU 4x, slow 4G, line: ${LINE}). median / p75 ms`);
console.log('step        build        commit/activ.  text           image          prerendered');
for (const s of ['toArticle', 'toRelated']) for (const b of builds) {
  const rs = all.filter((r) => r.build === b).map((r) => r[s]);
  const f = (k) => `${pct(rs.map((r) => r[k]), 0.5).toFixed(0)} / ${pct(rs.map((r) => r[k]), 0.75).toFixed(0)}`.padEnd(15);
  console.log(s.padEnd(11), b.padEnd(10), f('commit'), f('text'), f('image'), `${rs.filter((r) => r.prerendered).length}/${rs.length}`, `frame ${rs.filter((r) => r.shownFromFrame).length}`);
}
