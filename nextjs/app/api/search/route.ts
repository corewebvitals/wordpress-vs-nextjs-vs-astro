// GET /nextjs/api/search?q=... : one server query per search (the contract in shared/site.js, SEARCH API), for the
// queries typed on the search page. The page's first query is rendered on the server (app/search/page.tsx).
import type { NextRequest } from 'next/server';
import { searchSlow } from '@/lib/search';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const found = await searchSlow(request.nextUrl.searchParams.get('q') || '');
  return Response.json(found, { headers: { 'Cache-Control': 'no-store' } });
}
