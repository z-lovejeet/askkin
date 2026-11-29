import { defineConfig } from 'vite';
export default defineConfig({
  envDir: '../..', publicDir: 'public',
  resolve: { dedupe: ['firebase', '@firebase/app', '@firebase/auth', '@firebase/app-check', '@firebase/ai', '@firebase/firestore', '@firebase/remote-config', '@firebase/component', '@firebase/util'] },
  build: { rollupOptions: { input: { web: 'web.html', pipeline: 'pipeline.html' } } },
});
