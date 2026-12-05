// Does an extra DevTools (CDP) session switch Chrome's speculation rules off? The same visit three ways:
//   plain      no throttling, no extra session
//   puppeteer  CPU and network throttling through Puppeteer's own session (what the bench does)
//   extra      plus a second session from page.createCDPSession() with Network.enable (what many test scripts do)
// Per visit: load the home page, wait, tap the featured article, read activationStart on the new page
// (> 0 = it was prerendered).
//
//   node bench/speculation-devtools-check.mjs https://your-host [build] [runs]
import { createRequire } from 'node:module';
const require = createRequire('/opt/homebrew/lib/node_modules/');
const puppeteer = require('puppeteer');

const base = process.argv[2];
const build = process.argv[3] || 'astro';
const runs = Number(process.argv[4] || 5);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function visit(mode) {
  const browser = await puppeteer.launch({ headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const [page] = await browser.pages();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true });
  if (mode !== 'plain') {
    await page.emulateCPUThrottling(4);
    await page.emulateNetworkConditions({ download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8, latency: 150 });
  }
  if (mode === 'extra') {
    const cdp = await page.createCDPSession();
    await cdp.send('Network.enable');
  }
  await page.goto(`${base}/${build}/`, { waitUntil: 'load', timeout: 120000 });
  await wait(8000); // eager prerenders have time to finish
  const href = await page.$eval('.feature a', (a) => a.pathname);
  await page.click('.feature a');
  await page.waitForFunction((p) => location.pathname === p && document.readyState === 'complete', { timeout: 60000 }, href);
  const act = await page.evaluate(() => performance.getEntriesByType('navigation')[0].activationStart);
  await browser.close();
  return act;
}

const version = await (async () => { const b = await puppeteer.launch({ headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' }); const v = await b.version(); await b.close(); return v; })();
console.log(`${version}, ${build}, ${runs} visits per mode`);
for (const mode of ['plain', 'puppeteer', 'extra']) {
  const acts = [];
  for (let i = 0; i < runs; i++) acts.push(await visit(mode));
  console.log(mode.padEnd(10), `prerendered ${acts.filter((a) => a > 0).length}/${runs}`, `activationStart ${acts.map((a) => Math.round(a)).join(', ')}`);
}
