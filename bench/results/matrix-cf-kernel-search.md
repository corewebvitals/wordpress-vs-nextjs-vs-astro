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
| search | 1,296 (1,545) | 36 | 0.00 | 1,182 (1,545) | 40 | 0.00 | 1,304 (1,561) | 36 | 0.00 | 6 |

### Cached (same page again)

| Page | WordPress LCP | INP | CLS | Next.js LCP | INP | CLS | Astro LCP | INP | CLS | n |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| home | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| shop | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| product | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| journal | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| post | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| search | 322 (327) | 36 | 0.00 | 340 (343) | 32 | 0.00 | 318 (320) | 36 | 0.00 | 6 |

### Internal navigation (cached)

| Page | WordPress LCP | INP | CLS | Next.js LCP | INP | CLS | Astro LCP | INP | CLS | n |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| home | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| shop | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| product | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| journal | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| post | – (–) | – | – | – (–) | – | – | – (–) | – | – | 0 |
| search | 297 (301) 6/6p | 32 | 0.00 | 286 (289) 6/6p | 36 | 0.00 | 287 (289) 6/6p | 36 | 0.00 | 6 |

`Np` after an internal-navigation LCP: how many of the visits arrived on a prerendered page.
