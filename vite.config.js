import { defineConfig } from 'vite';

// Relative base from day one (ADR / plan §2): the production dist/ must work
// when served from any subpath (GitHub Pages, a nested folder, file-ish hosts),
// not only from a domain root.
export default defineConfig({
  base: './',
  server: {
    port: 5173,
  },
});
