import css from '@/lib/css.json';
import { base } from '@/lib/content';

// The shared stylesheets as external files, in the order given. `precedence` lets React hoist them into <head> (in
// render order: the layout's first, then the route's) and print each one once.
export const cssHref = (file: string) => `${base}css/${file}?v=${(css as Record<string, string>)[file]}`;
// The font files (public/fonts/), versioned the same way
export const fontHref = (file: string) => `${base}fonts/${file}?v=${(css as Record<string, string>)[file]}`;

export function Stylesheets({ files }: { files: string[] }) {
  return files.map((f) => <link key={f} rel="stylesheet" href={cssHref(f)} precedence="fieldnote" />);
}
