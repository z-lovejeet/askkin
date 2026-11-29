import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Two entry points: the public site (landing, privacy, demo pages) and the Kin Family PWA (/family).
export default defineConfig({
  envDir: '../..',
  plugins: [react(), tailwindcss()],
  build: { rollupOptions: { input: { main: 'index.html', family: 'family/index.html' } } },
});
