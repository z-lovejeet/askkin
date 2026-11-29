import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';
export default defineConfig({
  root: 'ext', envDir: '../../..', publicDir: '../public', base: '/',
  build: {
    outDir: '../dist-ext', emptyOutDir: true, target: 'esnext', minify: false,
    rollupOptions: { input: { offscreen: 'ext/offscreen.html', sidepanel: 'ext/sidepanel.html', background: 'ext/background.js' }, output: { entryFileNames: '[name].js', chunkFileNames: 'chunks/[name]-[hash].js' } },
  },
  plugins: [{ name: 'copy-manifest', writeBundle() { cpSync('ext/manifest.json', 'dist-ext/manifest.json'); } }],
});
