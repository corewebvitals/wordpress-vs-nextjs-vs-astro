// The Astro build's search API: a static site has no server of its own, so its search is a small service next to it,
// as a static shop would call a hosted search API. One query per search (Arjen, 2026-12-06: no cached search index in
// the browser, it doesn't scale to a real catalogue), with an artificial delay "that most resembles a real query":
// SEARCH_DELAY_MS, the measured server time of the WordPress database query for the same search. Next.js does the
// same in a route handler. Caddy sends /astro/api/* here.
//
//   GET /astro/api/search?q=<query>  -> { products, posts }  (the contract in shared/site.js, SEARCH API)
//   node astro/search-server.mjs [port=3103]   (reads the catalogue the build wrote, dist/search-index.json)
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const port = Number(process.argv[2] || 3103);
const DELAY = Number(process.env.SEARCH_DELAY_MS ?? 31); // 31 ms + ranking = the 34 ms of the WordPress route for "boot" (median, 2026-12-06)
const data = JSON.parse(readFileSync(new URL('./dist/search-index.json', import.meta.url), 'utf8'));
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Every query word somewhere in the fields; more words in the name first, then catalogue order
const rank = (list, fields, terms) =>
  list
    .map((item, order) => {
      const text = fields.map((f) => norm(item[f])).join(' ');
      if (!terms.every((t) => text.includes(t))) return null;
      const name = norm(item[fields[0]]);
      return { item, order, score: terms.filter((t) => name.includes(t)).length };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((r) => r.item);

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname !== '/astro/api/search') { res.writeHead(404).end(); return; }
  const terms = norm(url.searchParams.get('q') || '').split(/\s+/).filter(Boolean);
  const body = JSON.stringify(terms.length
    ? { products: rank(data.products, ['name', 'category', 'short', 'sku'], terms), posts: rank(data.posts, ['title', 'excerpt', 'category'], terms) }
    : { products: [], posts: [] });
  await sleep(DELAY);
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(body);
}).listen(port, '127.0.0.1', () => console.log(`astro search on 127.0.0.1:${port}, delay ${DELAY} ms`));
