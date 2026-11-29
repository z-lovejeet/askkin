import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.config';

export default defineConfig({
  envDir: '../..',
  plugins: [react(), tailwindcss(), crx({ manifest })],
  build: {
    target: 'esnext',
    // The offscreen document (AI host) isn't referenced by the manifest, so add it as an input.
    rollupOptions: { input: { offscreen: 'src/offscreen/index.html', onboarding: 'src/onboarding/index.html' } },
  },
  server: { port: 5174, strictPort: true, cors: { origin: [/chrome-extension:\/\//] } },
});
