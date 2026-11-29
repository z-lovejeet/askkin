import { defineConfig } from 'vite';
import { cpSync, writeFileSync } from 'node:fs';
const BUILD_ID = String(Date.now());
export default defineConfig({
  root: 'ext', define: { __BUILD_ID__: JSON.stringify(BUILD_ID) }, envDir: '../../..', publicDir: '../public', base: '/',
  build: {
    outDir: '../dist-ext', emptyOutDir: true, target: 'esnext', minify: false,
    rollupOptions: { input: { offscreen: 'ext/offscreen.html', sidepanel: 'ext/sidepanel.html', background: 'ext/background.js' }, output: { entryFileNames: '[name].js', chunkFileNames: 'chunks/[name]-[hash].js' } },
  },
  plugins: [{ name: 'copy-manifest', writeBundle() { cpSync('ext/manifest.json', 'dist-ext/manifest.json'); writeFileSync('dist-ext/build-id.txt', BUILD_ID); } }],
});
