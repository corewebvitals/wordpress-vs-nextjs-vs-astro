# Measurement matrix

54 measurements, 0 errors. Median of the runs (p75 in brackets for LCP). LCP and INP in ms.

## Mobile, slow 4G, CPU 4x slower

### Uncached (empty browser cache)

| Page | WordPress LCP | INP | CLS | Next.js LCP | INP | CLS | Astro LCP | INP | CLS | n |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| home | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| shop | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| product | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| journal | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| post | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| search | 1,778 (1,828) | 40 | 0.00 | 1,140 (1,159) | 40 | 0.07 | 1,486 (1,595) | 32 | 0.00 | 6 |

### Cached (same page again)

| Page | WordPress LCP | INP | CLS | Next.js LCP | INP | CLS | Astro LCP | INP | CLS | n |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| home | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| shop | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| product | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| journal | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| post | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| search | 324 (352) | 32 | 0.00 | 342 (344) | 32 | 0.00 | 312 (327) | 32 | 0.00 | 6 |

### Internal navigation (cached)

| Page | WordPress LCP | INP | CLS | Next.js LCP | INP | CLS | Astro LCP | INP | CLS | n |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| home | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| shop | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| product | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| journal | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| post | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| search | 292 (299) 6/6p | 32 | 0.00 | 293 (294) 6/6p | 40 | 0.00 | 291 (291) 6/6p | 32 | 0.00 | 6 |

`Np` after an internal-navigation LCP: how many of the visits arrived on a prerendered page.
