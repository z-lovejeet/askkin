// Typed message protocol between content scripts, the background service worker, the offscreen AI
// host and the side panel. Raw page/screen content only ever travels inside the browser.
export type ToOffscreen =
  | { target: 'offscreen'; type: 'status' };
export type OffscreenStatus = {
  deviceAi: string; appCheck: 'ok' | 'error' | 'pending'; thresholds: { pause: number; badge: number; popup: number }; cloudModel: string;
};
export async function sendToOffscreen<T>(msg: ToOffscreen): Promise<T> {
  return chrome.runtime.sendMessage(msg) as Promise<T>;
}
