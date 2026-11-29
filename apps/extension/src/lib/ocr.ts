// Local OCR (tesseract.js, bundled worker + WASM + eng data; nothing is fetched from a CDN).
import { createWorker, type Worker } from 'tesseract.js';
import type { OcrWord } from '@askkin/shared';

let workerP: Promise<Worker> | null = null;
export function warmOcr(): Promise<Worker> {
  const base = chrome.runtime.getURL('/');
  workerP ??= createWorker('eng', 1, {
    workerPath: `${base}tesseract/worker.min.js`, corePath: `${base}tesseract/core/`, langPath: `${base}tesseract/lang/`,
    workerBlobURL: false, gzip: true,
  });
  return workerP;
}

export async function ocr(image: Blob): Promise<{ text: string; words: OcrWord[]; ms: number }> {
  const t0 = performance.now();
  const worker = await warmOcr();
  const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
  const words: OcrWord[] = [];
  for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) for (const w of l.words) {
    if (w.confidence > 30 && w.text.trim()) words.push({ text: w.text, conf: Math.round(w.confidence), bbox: w.bbox });
  }
  return { text: data.text, words, ms: Math.round(performance.now() - t0) };
}
