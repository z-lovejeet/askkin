// Captures the visible tab in memory (never stored, never uploaded) and downscales to ≤1280 px wide
// for T1 (SPEC B7.1) and OCR.
export interface Shot { blob: Blob; base64: string; url: string; width: number; height: number; tabId: number; pageUrl: string }

export async function captureActiveTab(): Promise<Shot> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || tab.windowId === undefined) throw new Error('No open page to look at');
  if (/^(chrome|edge|about|chrome-extension):/.test(tab.url ?? '')) throw new Error('This is a browser settings page. Open the page you need help with, then press Help me.');
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const scale = Math.min(1, 1280 / bmp.width);
  const width = Math.round(bmp.width * scale), height = Math.round(bmp.height * scale);
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { blob, base64: btoa(s), url: URL.createObjectURL(blob), width, height, tabId: tab.id, pageUrl: tab.url ?? '' };
}
