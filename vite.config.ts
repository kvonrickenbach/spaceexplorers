import { defineConfig } from 'vite';

// Offline-first build: everything (JS, CSS, font, photos, audio) is inlined so the
// release is one self-contained index.html that runs from file:// with no network.
// scripts/inline-build.mjs performs the final JS/CSS inlining step.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    modulePreload: false,
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 100000,
  },
});
