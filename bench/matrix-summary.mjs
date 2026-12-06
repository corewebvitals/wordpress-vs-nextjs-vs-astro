// Tables from bench/results/matrix.jsonl: per profile and arrival, per page type, the median (and p75) LCP, INP and
// CLS of each build, as Markdown.
//   node bench/matrix-summary.mjs [file] > bench/results/matrix.md
import { readFileSync } from 'node:fs';

const rows = readFileSync(process.argv[2] || 'bench/results/matrix.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const pct = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
const BUILDS = ['wordpress', 'nextjs', 'astro'];
const NAMES = { wordpress: 'WordPress', nextjs: 'Next.js', astro: 'Astro' };
const PROFILES = { desktop: 'Desktop, full speed', fast4g: 'Mobile, fast 4G, CPU 4x slower', slow4g: 'Mobile, slow 4G, CPU 4x slower' };
const ARRIVALS = { uncached: 'Uncached (empty browser cache)', cached: 'Cached (same page again)', navigation: 'Internal navigation (cached)' };
const PAGES = ['home', 'shop', 'product', 'journal', 'post', 'search'];
const ms = (v) => (Number.isFinite(v) ? `${Math.round(v).toLocaleString('en-US')}` : '–');
const cls = (v) => (Number.isFinite(v) ? v.toFixed(2) : '–');

const errors = rows.filter((r) => r.arrival === 'error');
console.log(`# Measurement matrix\n\n${rows.length - errors.length} measurements, ${errors.length} errors. Median of the runs (p75 in brackets for LCP). LCP and INP in ms.\n`);
for (const [p, pName] of Object.entries(PROFILES)) {
  if (!rows.some((r) => r.profile === p)) continue;
  console.log(`## ${pName}\n`);
  for (const [a, aName] of Object.entries(ARRIVALS)) {
    const set = rows.filter((r) => r.profile === p && r.arrival === a);
    if (!set.length) continue;
    console.log(`### ${aName}\n`);
    console.log(`| Page | ${BUILDS.map((b) => `${NAMES[b]} LCP | INP | CLS`).join(' | ')} | n |`);
    console.log(`|---|${BUILDS.map(() => '---:|---:|---:').join('|')}|---:|`);
    for (const page of PAGES) {
      const cells = BUILDS.map((b) => {
        const s = set.filter((r) => r.build === b && r.page === page);
        const nav = s.filter((r) => r.navType === 'prerender').length;
        const lcp = `${ms(pct(s.map((r) => r.LCP), 0.5))} (${ms(pct(s.map((r) => r.LCP), 0.75))})${a === 'navigation' && s.length ? ` ${nav}/${s.length}p` : ''}`;
        return `${lcp} | ${ms(pct(s.map((r) => r.INP), 0.5))} | ${cls(pct(s.map((r) => r.CLS), 0.5))}`;
      });
      const n = Math.min(...BUILDS.map((b) => set.filter((r) => r.build === b && r.page === page).length));
      console.log(`| ${page} | ${cells.join(' | ')} | ${n} |`);
    }
    console.log('');
  }
}
if (a_note()) console.log('`Np` after an internal-navigation LCP: how many of the visits arrived on a prerendered page.');
function a_note() { return rows.some((r) => r.arrival === 'navigation'); }
if (errors.length) { console.log('\n## Errors\n'); for (const e of errors) console.log(`- ${e.profile} ${e.build} ${e.page} run ${e.run}: ${e.error}`); }
