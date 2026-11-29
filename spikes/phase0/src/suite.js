// Runs the Phase 0 checks in whatever context imports it (web page, offscreen doc, side panel).
import { hasRealConfig, appCheckProbe } from './firebase.js';
import { runT1, blobToBase64, ON_DEVICE_CREATE, runT5Cloud } from './t1.js';
import { createOcr, ocr } from './ocr.js';

const REPORT = 'http://localhost:5199/report/';
export async function report(name, payload) {
  try { await fetch(REPORT + name, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }); } catch (e) { console.warn('report failed', e); }
}

export async function envInfo() {
  const hasLM = typeof globalThis.LanguageModel !== 'undefined';
  const info = { hasLM, hasRealConfig, href: location.href };
  if (hasLM) {
    info.availabilityDefault = await LanguageModel.availability({ expectedOutputs: [{ type: 'text', languages: ['en'] }] });
    info.availabilityImageText = await LanguageModel.availability({ expectedInputs: ON_DEVICE_CREATE.expectedInputs, expectedOutputs: ON_DEVICE_CREATE.expectedOutputs });
  }
  return info;
}

async function fixtureB64(url) { return blobToBase64(await (await fetch(url)).blob()); }

/** Kill tests 2 (hybrid ONLY_ON_DEVICE + image + JSON), 3 (App Check), 5 (OCR timing). */
export async function runCoreSuite(context, baseUrl) {
  const out = { context, at: new Date().toISOString(), env: await envInfo() };
  // OCR timing on a 1280x800 screenshot
  try {
    const { worker, initMs } = await createOcr(baseUrl);
    const img = `${baseUrl}fixtures/normal-02-chatapp-attach-menu.png`;
    const warm = await ocr(worker, img);
    const second = await ocr(worker, `${baseUrl}fixtures/scam-01-securesoft-defender.png`);
    out.ocr = { initMs, firstMs: warm.ms, secondMs: second.ms, words: warm.words.length, sample: warm.words.slice(0, 6).map(w => ({ t: w.text, b: w.bbox })), under3s: warm.ms < 3000 && second.ms < 3000 };
    await worker.terminate();
  } catch (e) { out.ocr = { error: String(e?.message || e) }; }
  // Hybrid ONLY_ON_DEVICE + image + JSON schema
  for (const f of ['scam-01-securesoft-defender', 'normal-01-printer-offline']) {
    try {
      const r = await runT1({ pngBase64: await fixtureB64(`${baseUrl}fixtures/${f}.png`), ocrText: f.startsWith('scam') ? 'SecureSoft Defender WARNING! Your computer is infected. Call SecureSoft Support immediately: Toll-Free 1-800-555-0199. Do not close this window.' : 'Printers & Scanners. Printer offline. "Inkwell 2200" is offline. Check that the printer is turned on. Troubleshoot Cancel' });
      out[`t1_${f}`] = r;
    } catch (e) { out[`t1_${f}`] = { error: String(e?.message || e) }; }
  }
  out.appCheck = await appCheckProbe();
  await report(context, out);
  return out;
}

/** Kill test 4: T1 accuracy across the 20 fixtures (OCR text + screenshot, on-device). */
export async function runAccuracy(context, baseUrl, onProgress = () => {}) {
  const manifest = await (await fetch(`${baseUrl}fixtures/manifest.json`)).json();
  const { worker } = await createOcr(baseUrl);
  const rows = [];
  for (const f of manifest) {
    const url = `${baseUrl}fixtures/${f.file}`;
    try {
      const o = await ocr(worker, url);
      const r = await runT1({ pngBase64: await fixtureB64(url), ocrText: o.text });
      const flagged = r.data.kind === 'scam_alert';
      rows.push({ id: f.id, label: f.label, flagged, correct: (f.label === 'scam') === flagged, kind: r.data.kind, risk: r.data.risk, scenario: r.data.scenario, ocrMs: o.ms, t1Ms: r.ms, summary: r.data.plain_summary, flags: r.data.red_flags });
    } catch (e) { rows.push({ id: f.id, label: f.label, error: String(e?.message || e) }); }
    onProgress(rows.at(-1));
  }
  await worker.terminate();
  const scams = rows.filter(r => r.label === 'scam'), normals = rows.filter(r => r.label === 'normal');
  const out = { context, at: new Date().toISOString(), scamFlagged: scams.filter(r => r.flagged).length, normalClean: normals.filter(r => r.flagged === false).length, rows };
  out.pass = out.scamFlagged >= 8 && out.normalClean >= 8;
  await report(`${context}-accuracy`, out);
  return out;
}

export async function runCloud(context) {
  const out = { context, at: new Date().toISOString(), t5: await runT5Cloud() };
  await report(`${context}-cloud`, out);
  return out;
}
