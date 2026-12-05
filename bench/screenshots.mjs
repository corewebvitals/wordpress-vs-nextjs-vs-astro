// Full-page screenshots of every page type in all three builds, at phone and desktop width.
//   node bench/screenshots.mjs https://your-host
import { createRequire } from 'node:module';
const require = createRequire('/opt/homebrew/lib/node_modules/');
const puppeteer = require('puppeteer');

const base = process.argv[2];
const builds = ['wordpress', 'nextjs', 'astro'];
const pages = { home: '', archive: 'articles/', article: 'pace-the-climb/' };
const widths = [390, 1280];

import { mkdirSync } from 'node:fs';
mkdirSync('proof/screenshots/pages', { recursive: true });
const browser = await puppeteer.launch({ headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const w of widths) for (const [name, path] of Object.entries(pages)) for (const b of builds) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: 900, deviceScaleFactor: 1 });
  await page.goto(`${base}/${b}/${path}`, { waitUntil: 'networkidle2', timeout: 90000 });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: `proof/screenshots/pages/${name}-${w}-${b}.png`, fullPage: true });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  console.log(name, w, b, 'height', h);
  await page.close();
}
await browser.close();
