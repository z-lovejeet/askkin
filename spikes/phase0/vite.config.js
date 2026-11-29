import { defineConfig } from 'vite';
export default defineConfig({ envDir: '../..', publicDir: 'public', build: { rollupOptions: { input: { web: 'web.html' } } } });
