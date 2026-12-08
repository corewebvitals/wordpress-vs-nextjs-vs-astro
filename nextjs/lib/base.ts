// The basePath with a trailing slash, in a module of its own: client components (Icon via Header and Overlay) import
// it, and importing it from content.ts would put the whole catalogue, the articles and next/image in the browser's
// JavaScript.
export const base = '/nextjs/'; // next.config basePath + trailing slash
