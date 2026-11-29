import { defineManifest } from '@crxjs/vite-plugin';
import pkg from './package.json' with { type: 'json' };

export default defineManifest({
  manifest_version: 3,
  name: 'Kin Guard by AskKin',
  short_name: 'Kin Guard',
  version: pkg.version,
  description: 'Help with any screen and a scam shield for your parents. Their screen never leaves their computer.',
  minimum_chrome_version: '139',
  icons: { 16: 'icons/icon16.png', 48: 'icons/icon48.png', 128: 'icons/icon128.png' },
  action: { default_title: 'Open Kin Guard', default_icon: { 16: 'icons/icon16.png', 48: 'icons/icon48.png' } },
  side_panel: { default_path: 'src/sidepanel/index.html' },
  background: { service_worker: 'src/background/index.ts', type: 'module' },
  permissions: ['activeTab', 'tabs', 'scripting', 'storage', 'sidePanel', 'offscreen', 'alarms'],
  host_permissions: ['<all_urls>'],
  content_security_policy: { extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" },
  content_scripts: [
    { matches: ['http://*/*', 'https://*/*'], js: ['src/content/main-world.ts'], run_at: 'document_start', world: 'MAIN' },
    { matches: ['http://*/*', 'https://*/*'], js: ['src/content/index.ts'], run_at: 'document_idle' },
  ],
});
