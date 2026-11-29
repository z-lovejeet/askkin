// Spike service worker: on install, create the offscreen document (which auto-runs the suite).
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument();
  await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['WORKERS', 'DOM_PARSER'], justification: 'Run on-device AI (Gemini Nano via Firebase AI Logic) and local OCR' });
}
chrome.runtime.onInstalled.addListener(() => ensureOffscreen());
chrome.runtime.onMessage.addListener((msg) => { if (msg?.type === 'rerun-offscreen') ensureOffscreen(); });
// Also probe LanguageModel availability from the service worker itself.
fetch('http://localhost:5199/report/ext-sw', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hasLM: typeof globalThis.LanguageModel !== 'undefined', at: new Date().toISOString() }) }).catch(() => {});
