// Runs the Help me pipeline on rendered demo screens: OCR → T1 (on device) → T5 (cloud) → matchLabel → arrows.
import { initKin } from '../../../packages/shared/src/firebase/init.ts';
import { runTask, matchLabel, redact, T5_GUIDED_STEPS } from '../../../packages/shared/src/index.ts';
import { createOcr, ocr } from './ocr.js';
const report = (name: string, payload: unknown) => fetch('http://localhost:5199/report/' + name, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => {});

initKin(import.meta.env as never, { context: 'web' });
const log = (o: unknown) => { document.getElementById('log')!.textContent += (typeof o === 'string' ? o : JSON.stringify(o)) + '\n'; };
const b64 = async (url: string) => { const buf = new Uint8Array(await (await fetch(url)).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(s); };

async function arrows(url: string, items: { n: number; box: { x0: number; y0: number; x1: number; y1: number } | null }[]) {
  const img = await createImageBitmap(await (await fetch(url)).blob());
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
  for (const it of items) if (it.box) {
    g.strokeStyle = '#4F46E5'; g.lineWidth = 5; g.strokeRect(it.box.x0 - 8, it.box.y0 - 6, it.box.x1 - it.box.x0 + 16, it.box.y1 - it.box.y0 + 12);
    g.fillStyle = '#4F46E5'; g.beginPath(); g.arc(Math.max(40, it.box.x0 - 60), it.box.y0 - 30, 22, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.fillText(String(it.n), Math.max(40, it.box.x0 - 60), it.box.y0 - 21);
  }
  return c.toDataURL('image/png');
}

(window as unknown as { runPipeline: () => Promise<unknown> }).runPipeline = async () => {
  const { worker } = await createOcr('/');
  const out: Record<string, unknown> = {};
  for (const [name, expect] of [['chatapp', 'Photos & Videos'], ['printer', 'Troubleshoot'], ['email', 'Attach files'], ['virus-alert', '']] as const) {
    const url = `/fixtures/demo-${name}.png`;
    try {
      const o = await ocr(worker, url);
      const t1 = await runTask('screen_triage', [{ inlineData: { mimeType: 'image/png', data: await b64(url) } }, { text: `OCR text from the screen:\n"""${o.text.slice(0, 6000)}"""` }]);
      const row: Record<string, unknown> = { ocrMs: o.ms, t1Ms: t1.ms, t1Source: t1.source, kind: t1.data.kind, risk: t1.data.risk, summary: t1.data.plain_summary, q: t1.data.suggested_question, labels: t1.data.ui_labels };
      if (t1.data.kind !== 'scam_alert') {
        const labels = t1.data.ui_labels.map((l) => redact(l).text).filter((l) => !l.includes('['));
        const prompt = `${T5_GUIDED_STEPS('English')}\n\nScreen: ${redact(t1.data.plain_summary).text}\nOn-screen labels: ${labels.join(' | ')}\nApp: ${redact(t1.data.app_guess).text}. OS: ${t1.data.os_guess}.\nQuestion: ${redact(t1.data.suggested_question).text}`;
        const t5 = await runTask('guided_steps', prompt);
        const items = t5.data.steps.map((s) => ({ n: s.n, instruction: s.instruction, target_label: s.target_label, box: s.target_label ? matchLabel(s.target_label, o.words)?.box ?? null : null }));
        row.t5 = { ms: t5.ms, source: t5.source, grounded: t5.grounded, items, sent: t5.sent?.text };
        row.expectedHit = items.some((i) => i.box && i.target_label && i.target_label.toLowerCase().includes(expect.toLowerCase().split(' ')[0]!));
        row.anyArrow = items.some((i) => i.box);
        await report(`pipeline-${name}-png`, { png: await arrows(url, items) });
      }
      out[name] = row; log({ name, ...row, t5: undefined });
    } catch (e) { out[name] = { error: String((e as Error).message) }; log({ name, error: String((e as Error).message) }); }
  }
  await report('pipeline', out);
  return out;
};
log('ready: call runPipeline()');
