import css from '@/lib/css.json';
import { base } from '@/lib/base'; // not '@/lib/content': that pulls the whole catalogue into the client bundle

// Every icon comes from one SVG map (shared/icons.svg, served as /nextjs/icons.svg?v=<content hash>) with <use>; the
// sizes come from the CSS. The same symbols in all three builds.
export const iconMap = `${base}icons.svg?v=${(css as Record<string, string>)['icons.svg']}`;

export type IconName = 'menu' | 'search' | 'user' | 'cart' | 'close' | 'chevron' | 'truck' | 'return' | 'chat';

export function Icon({ name }: { name: IconName }) {
  return (
    <svg width="24" height="24" aria-hidden="true">
      <use href={`${iconMap}#${name}`} />
    </svg>
  );
}

export function Logo() {
  return (
    <svg width="28" height="28" aria-hidden="true">
      <use href={`${iconMap}#logo`} />
    </svg>
  );
}

const PAYMENTS = [
  ['pay-credit', 'Credit card'],
  ['pay-debit', 'Debit card'],
  ['pay-bank', 'Bank transfer'],
  ['pay-wallet', 'Mobile wallet'],
  ['pay-later', 'Pay later'],
] as const;

export function PaymentIcons() {
  return PAYMENTS.map(([id, label]) => (
    <li key={id}>
      <svg width="46" height="30" role="img" aria-label={label}>
        <use href={`${iconMap}#${id}`} />
      </svg>
    </li>
  ));
}
