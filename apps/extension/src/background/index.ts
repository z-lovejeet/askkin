// Background service worker: opens the side panel, keeps the offscreen AI host alive, routes messages.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

const OFFSCREEN_URL = 'src/offscreen/index.html';
let creating: Promise<void> | null = null;

export async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: [chrome.offscreen.Reason.WORKERS, chrome.offscreen.Reason.DOM_PARSER],
    justification: 'Runs on-device AI (Gemini Nano via Firebase AI Logic) and local OCR so Scam Shield works with the side panel closed.',
  }).finally(() => { creating = null; });
  await creating;
}

chrome.runtime.onInstalled.addListener(() => { void ensureOffscreen(); });
chrome.runtime.onStartup.addListener(() => { void ensureOffscreen(); });
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'ensure-offscreen') { ensureOffscreen().then(() => sendResponse(true)); return true; }
  return false;
});
