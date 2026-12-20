// The react-dom exports this build uses (no @types/react-dom dependency for two functions).
declare module 'react-dom' {
  export function flushSync<R>(fn: () => R): R;
  export function preload(
    href: string,
    options:
      | { as: 'image'; imageSrcSet?: string; imageSizes?: string; fetchPriority?: 'high' | 'low' | 'auto'; media?: string }
      | { as: 'font'; type: string; crossOrigin: '' | 'anonymous' },
  ): void;
}
