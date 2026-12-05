// Medians side by side from several real-visit result files: what each change to the method or the builds did.
//
//   node bench/summary.mjs bench/results/real-chrome-devtools-line.json bench/results/real-chrome.json [...]
//   node bench/summary.mjs --metric fcp bench/results/real-chrome-*.json
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const args = process.argv.slice(2);
let metric = 'lcp';
const mi = args.indexOf('--metric');
if (mi >= 0) { metric = args[mi + 1]; args.splice(mi, 2); }

const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const files = args.map((f) => ({ name: basename(f, '.json').replace(/^real-chrome-?/, '') || 'final', rows: JSON.parse(readFileSync(f, 'utf8')) }));

console.log(`${metric.toUpperCase()} median ms`);
console.log(['page', 'build', ...files.map((f) => f.name)].map((s, i) => (i < 2 ? s.padEnd(9) : s.padStart(Math.max(10, s.length + 2)))).join(''));
for (const page of ['home', 'archive', 'article']) {
  for (const build of ['wordpress', 'nextjs', 'astro']) {
    const cells = files.map((f) => {
      const v = f.rows.filter((r) => r.page === page && r.build === build && !r.errors?.length).map((r) => r[metric]);
      return v.length ? String(Math.round(median(v))) : '-';
    });
    console.log([page.padEnd(9), build.padEnd(9), ...cells.map((c, i) => c.padStart(Math.max(10, files[i].name.length + 2)))].join(''));
  }
}
