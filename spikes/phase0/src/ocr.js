// Phase 0 spike: local OCR with bundled tesseract.js assets (no CDN).
import { createWorker } from 'tesseract.js';

export async function createOcr(baseUrl) {
  const t0 = performance.now();
  const worker = await createWorker('eng', 1 /* OEM.LSTM_ONLY */, {
    workerPath: `${baseUrl}tesseract/worker.min.js`,
    corePath: `${baseUrl}tesseract/core/`,
    langPath: `${baseUrl}tesseract/lang/`,
    workerBlobURL: false,
    gzip: true,
  });
  return { worker, initMs: Math.round(performance.now() - t0) };
}

export async function ocr(worker, image) {
  const t0 = performance.now();
  const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
  const words = [];
  for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) for (const w of l.words) {
    words.push({ text: w.text, conf: Math.round(w.confidence), bbox: w.bbox });
  }
  return { text: data.text, words, ms: Math.round(performance.now() - t0) };
}
