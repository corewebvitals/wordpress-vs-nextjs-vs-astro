// Medians per build and page from bench/raw/lh/*.json -> bench/results/lighthouse.json + a table.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
const dir = 'bench/raw/lh';
const rows = {};
for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const run = f.replace(/\.report\.json$|\.json$/, '');
  const [build, page] = f.split('-');
  const lh = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'));
  const a = lh.audits;
  const items = a['resource-summary']?.details?.items || [];
  const kb = (type) => (items.find((i) => i.resourceType === type)?.transferSize || 0) / 1024;
  const n = (type) => items.find((i) => i.resourceType === type)?.requestCount || 0;
  (rows[`${build}|${page}`] ||= []).push({
    run,
    score: lh.categories.performance.score * 100,
    fcp: a['first-contentful-paint'].numericValue,
    lcp: a['largest-contentful-paint'].numericValue,
    tbt: a['total-blocking-time'].numericValue,
    cls: a['cumulative-layout-shift'].numericValue,
    si: a['speed-index'].numericValue,
    ttfb: a['server-response-time']?.numericValue ?? 0,
    totalKB: kb('total'), htmlKB: kb('document'), jsKB: kb('script'), cssKB: kb('stylesheet'), imgKB: kb('image'), fontKB: kb('font'),
    requests: n('total'), jsRequests: n('script'),
  });
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); const k = s.length; return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2; };
const out = {};
for (const [key, runs] of Object.entries(rows)) {
  out[key] = { runs: runs.length };
  for (const m of Object.keys(runs[0]).filter((k) => k !== 'run')) out[key][m] = median(runs.map((r) => r[m]));
  // the run whose LCP is closest to the median: its report is the one shown in proof/lighthouse
  out[key].medianRun = [...runs].sort((a, b) => Math.abs(a.lcp - out[key].lcp) - Math.abs(b.lcp - out[key].lcp))[0].run;
}
// The median run's report per build and page goes to proof/lighthouse/ (HTML to open, JSON for the viewer).
mkdirSync('proof/lighthouse', { recursive: true });
for (const [key, r] of Object.entries(out)) {
  const [build, page] = key.split('|');
  for (const ext of ['html', 'json']) {
    const src = `${dir}/${r.medianRun}.report.${ext}`;
    if (existsSync(src)) copyFileSync(src, `proof/lighthouse/${build}-${page}.${ext}`);
  }
}
mkdirSync('bench/results', { recursive: true });
writeFileSync('bench/results/lighthouse.json', JSON.stringify(out, null, 2) + '\n');
console.log('page     build      runs score  FCP   LCP   TBT   CLS    total KB  HTML  JS    CSS  img   font  req  JSreq');
for (const page of ['home', 'archive', 'article']) for (const build of ['wordpress', 'nextjs', 'astro']) {
  const r = out[`${build}|${page}`]; if (!r) continue;
  const p = (v, w = 6, d = 0) => v.toFixed(d).padStart(w);
  console.log(page.padEnd(8), build.padEnd(10), p(r.runs, 4), p(r.score, 5), p(r.fcp), p(r.lcp), p(r.tbt), p(r.cls, 6, 3), p(r.totalKB, 9), p(r.htmlKB, 5, 1), p(r.jsKB, 6, 1), p(r.cssKB, 5, 1), p(r.imgKB), p(r.fontKB, 5), p(r.requests, 5), p(r.jsRequests, 5));
}
