// Probe cloud quota per model, with and without grounding.
import { getGenerativeModel, InferenceMode } from 'firebase/ai';
import { ai } from './firebase.js';
export async function probe(models, grounding) {
  const out = [];
  for (const model of models) {
    const p = { model, ...(grounding ? { tools: [{ googleSearch: {} }] } : {}) };
    try {
      const r = await getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: p }, { timeout: 20000 }).generateContent('Reply with the single word OK.');
      out.push({ model, grounding, ok: true, text: r.response.text().slice(0, 20) });
    } catch (e) { out.push({ model, grounding, ok: false, err: String(e.message).match(/\[(\d+) [^\]]*\][^.]*\./)?.[0] ?? String(e.message).slice(0, 160) }); }
    await new Promise(r => setTimeout(r, 1500));
  }
  return out;
}
import { GuidedStepsJsonSchema } from './t1.js';
export async function t5NoGrounding() {
  const m = getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: { model: 'gemini-3.5-flash-lite', generationConfig: { responseMimeType: 'application/json', responseSchema: GuidedStepsJsonSchema } } }, { timeout: 25000 });
  const t0 = performance.now();
  const r = await m.generateContent('You are a patient tech helper for an older adult. Give at most 7 short numbered steps; each names the exact on-screen label to click (target_label) copied from the labels list. Cite up to 3 official help pages you are confident exist (title+url). Screen: A chat window with the attachment menu open. On-screen labels: Document | Photos & Videos | Camera | Contact | Poll | Type a message. App: web chat app. OS: macos. Question: How do I send a photo in this chat? Answer in English.');
  return { ms: Math.round(performance.now() - t0), source: r.response.inferenceSource, json: JSON.parse(r.response.text()) };
}
