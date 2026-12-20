import Link from 'next/link';
import { base } from '@/lib/base';

// Every link in the build goes through here. A link inside the shop is a next/link: the router prefetches the next
// page's RSC payload while the link is in view, and a click swaps the page in place (a client-side navigation, a soft
// navigation in Chrome), with React, the layout, the cart and the fonts already in memory. Next.js adds the basePath
// itself, so the href loses it here. Any other link (an anchor, another build, an outside site, tel: or mailto:) stays
// a plain <a>.
export function A({ href, ...props }: React.ComponentProps<'a'> & { href: string }) {
  if (!href.startsWith(base)) return <a href={href} {...props} />;
  return <Link href={href.slice(base.length - 1)} {...props} />;
}
