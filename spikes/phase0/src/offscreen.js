import { runCoreSuite, runAccuracy, runCloud, report } from './suite.js';
const base = chrome.runtime.getURL('/');
(async () => {
  try {
    await runCoreSuite('ext-offscreen', base);
    if (import.meta.env.VITE_FB_API_KEY) await runCloud('ext-offscreen');
  } catch (e) { await report('ext-offscreen-error', { error: String(e?.stack || e) }); }
})();
