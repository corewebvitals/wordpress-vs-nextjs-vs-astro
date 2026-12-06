// The one react-dom export the client components use (no @types/react-dom dependency for one function).
declare module 'react-dom' {
  export function flushSync<R>(fn: () => R): R;
}
