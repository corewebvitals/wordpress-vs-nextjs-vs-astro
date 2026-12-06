// GET /nextjs/api/search?q=... : one server query per search (the contract in shared/site.js, SEARCH API). Ranked
// here, then held for SEARCH_DELAY_MS, so the answer takes as long as the WordPress build's database query: this
// shop's catalogue fits in memory, a real one doesn't.
import type { NextRequest } from 'next/server';
import { search } from '@/lib/search';

export const dynamic = 'force-dynamic';

const delay = () => {
  const ms = Number(process.env.SEARCH_DELAY_MS);
  return process.env.SEARCH_DELAY_MS && ms >= 0 ? ms : 31; // 31 ms + ranking = the 34 ms of the WordPress route for "boot" (median, 2026-12-06)
};

export async function GET(request: NextRequest) {
  const found = search(request.nextUrl.searchParams.get('q') || '');
  await new Promise((resolve) => setTimeout(resolve, delay()));
  return Response.json(found, { headers: { 'Cache-Control': 'no-store' } });
}
