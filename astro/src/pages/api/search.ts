// GET /astro/api/search/?q=... (with the slash: trailingSlash "always") : one query per search (the contract in shared/site.js, SEARCH API), for the queries
// typed on the search page. Rendered on demand by the Astro server (src/lib/search.ts).
import type { APIRoute } from 'astro';
import { search } from '../../lib/search';

export const prerender = false;

export const GET: APIRoute = async ({ url }) =>
  new Response(JSON.stringify(await search(url.searchParams.get('q') || '')), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
