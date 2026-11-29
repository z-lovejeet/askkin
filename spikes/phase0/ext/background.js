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

// Dev-only auto-reload: every 30 s compare our baked build id with the latest build on disk.
chrome.alarms.create('devreload', { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== 'devreload') return;
  try { const id = await (await fetch('http://localhost:5199/build-id')).text(); if (id && id !== __BUILD_ID__) chrome.runtime.reload(); } catch {}
});
