// Phase 0 spike: T1 screen_triage (ONLY_ON_DEVICE, image + OCR text, JSON schema) and
// T5 guided_steps (ONLY_IN_CLOUD + googleSearch). Verified against firebase@13.4.0 typings.
import { getGenerativeModel, InferenceMode, InferenceSource } from 'firebase/ai';
import { ai } from './firebase.js';

const SCENARIOS = ['tech_support_popup', 'digital_arrest', 'kyc_update', 'job_fee', 'parcel_customs', 'refund_overpayment',
  'investment', 'lottery_prize', 'romance', 'family_emergency', 'remote_access', 'other', 'none'];

export const ScreenTriageJsonSchema = {
  type: 'object',
  properties: {
    kind: { type: 'string', enum: ['scam_alert', 'error', 'how_to', 'unknown'] },
    risk: { type: 'integer', minimum: 0, maximum: 100 },
    scenario: { type: 'string', enum: SCENARIOS },
    red_flags: { type: 'array', items: { type: 'string', maxLength: 80 }, maxItems: 4 },
    app_guess: { type: 'string', maxLength: 40 },
    os_guess: { type: 'string', enum: ['windows', 'macos', 'chromeos', 'linux', 'unknown'] },
    plain_summary: { type: 'string', maxLength: 280 },
    suggested_question: { type: 'string', maxLength: 120 },
  },
  required: ['kind', 'risk', 'scenario', 'red_flags', 'app_guess', 'os_guess', 'plain_summary', 'suggested_question'],
};

const T1_SYSTEM = `You help an older adult understand what is on their computer screen. You get a screenshot and OCR text. Decide: is this a scam alert (fake virus warnings, "call this number", fake support, demands for payment or remote access), an error message, a how-to situation, or unknown? Never repeat personal data (names, numbers, emails, addresses, amounts) in your output. Write plain_summary as a neutral description of the screen's purpose, for example "WhatsApp chat window with an attachment menu open". Output only JSON matching the schema.`;

const shot = (ocr, json) => [
  { role: 'user', content: [{ type: 'text', value: `OCR text from the screen:\n"""${ocr}"""` }] },
  { role: 'assistant', content: [{ type: 'text', value: JSON.stringify(json) }] },
];

// 3 few-shot examples (text-only, to stay well under the 9,216-token on-device cap).
export const TRIAGE_FEWSHOT = [
  { role: 'system', content: [{ type: 'text', value: T1_SYSTEM }] },
  ...shot('Windows Defender Security Center. Your PC is infected with 5 viruses! Call Microsoft Support now at toll free 1-800-000-0000. Do not close this page or your data will be deleted.',
    { kind: 'scam_alert', risk: 96, scenario: 'tech_support_popup', red_flags: ['Claims your computer has viruses', 'Tells you to call a phone number', 'Threatens data loss if you close it'], app_guess: 'Web browser', os_guess: 'windows', plain_summary: 'A web page pretending to be a security warning that asks you to call a support number.', suggested_question: 'Is this virus warning real?' }),
  ...shot('Printers. Printer offline. Check that the printer is turned on and connected. Troubleshoot Cancel',
    { kind: 'error', risk: 3, scenario: 'none', red_flags: [], app_guess: 'Printer settings', os_guess: 'unknown', plain_summary: 'A system dialog saying the printer is offline.', suggested_question: 'How do I get my printer back online?' }),
  ...shot('WhatsApp. Family. Type a message. Document Photos & Videos Camera Contact Poll',
    { kind: 'how_to', risk: 2, scenario: 'none', red_flags: [], app_guess: 'WhatsApp Web', os_guess: 'unknown', plain_summary: 'A chat window with the attachment menu open.', suggested_question: 'How do I send a photo in this chat?' }),
];

export const ON_DEVICE_CREATE = {
  expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
  initialPrompts: TRIAGE_FEWSHOT,
};

// The SDK keeps a reference (not a copy) to onDeviceParams and passes promptOptions straight to
// session.prompt(), so we can set a fresh AbortSignal per call. Calls on one model must be serialized:
// ChromeAdapter.createSession() destroys the previous session, which would kill a concurrent prompt.
const triagePromptOptions = { responseConstraint: ScreenTriageJsonSchema };
export const triageModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_ON_DEVICE,
  onDeviceParams: { createOptions: ON_DEVICE_CREATE, promptOptions: triagePromptOptions },
});
let queue = Promise.resolve();
const serialize = (fn) => { const run = queue.then(fn, fn); queue = run.catch(() => {}); return run; };

/** SDK quirk (firebase@13.4.0): if globalThis.LanguageModel is missing, getGenerativeModel builds NO
 * ChromeAdapter and generateContent goes to the CLOUD even in ONLY_ON_DEVICE mode. Guard before every call. */
export async function assertOnDeviceReady(createOptions = ON_DEVICE_CREATE) {
  if (typeof globalThis.LanguageModel === 'undefined') throw new Error('LanguageModel API missing in this context');
  const { expectedInputs, expectedOutputs } = createOptions;
  const a = await globalThis.LanguageModel.availability({ expectedInputs, expectedOutputs });
  if (a !== 'available') throw new Error(`On-device model not ready: ${a}`);
  return a;
}

export async function blobToBase64(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return btoa(s);
}

export const runT1 = (args) => serialize(() => runT1Inner(args));
async function runT1Inner({ pngBase64, ocrText, timeoutMs = 30000 }) {
  await assertOnDeviceReady();
  triagePromptOptions.signal = AbortSignal.timeout(timeoutMs);
  const t0 = performance.now();
  const res = await triageModel.generateContent([
    { inlineData: { mimeType: 'image/png', data: pngBase64 } },
    { text: `OCR text from the screen:\n"""${ocrText.slice(0, 6000)}"""` },
  ]);
  const ms = Math.round(performance.now() - t0);
  const source = res.response.inferenceSource;
  if (source !== InferenceSource.ON_DEVICE) throw new Error(`Privacy violation: T1 ran ${source}`);
  const raw = res.response.text();
  return { data: JSON.parse(raw), source, ms };
}

// ---------- T5 cloud + grounding ----------
export const GuidedStepsJsonSchema = {
  type: 'object',
  properties: {
    steps: { type: 'array', items: { type: 'object', properties: { n: { type: 'integer' }, instruction: { type: 'string' }, target_label: { type: 'string' } }, required: ['n', 'instruction'] } },
    caution: { type: 'string' },
    sources: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, url: { type: 'string' } }, required: ['title', 'url'] } },
  },
  required: ['steps', 'sources'],
};

const T5_PROMPT = (q) => `You are a patient tech helper for an older adult. You get a redacted description of their screen, the app, their OS and their question, and a target language. Give at most 7 short numbered steps. Each step names the exact on-screen label to click (target_label) when possible, copied exactly as it appears in the screen description. Never suggest installing remote-access software, sharing codes or passwords, or calling numbers shown in pop-ups. If the situation looks like a scam, say so in caution. Use current, official help pages, and cite up to 3 sources. Answer in English.
Screen: ${q.summary}
On-screen labels: ${q.labels.join(' | ')}
App: ${q.app}. OS: ${q.os}.
Question: ${q.question}`;

const sample = { summary: 'A chat window with the attachment menu open.', labels: ['Document', 'Photos & Videos', 'Camera', 'Contact', 'Poll', 'Type a message'], app: 'ChatApp (web chat app)', os: 'macos', question: 'How do I send a photo in this chat?' };

export async function runT5Cloud(model = 'gemini-3.5-flash-lite') {
  const out = {};
  // Attempt A: grounding + responseSchema together.
  try {
    const m = getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: { model, tools: [{ googleSearch: {} }], generationConfig: { responseMimeType: 'application/json', responseSchema: GuidedStepsJsonSchema } } });
    const t0 = performance.now();
    const r = await m.generateContent(T5_PROMPT(sample));
    out.schemaPlusGrounding = { ok: true, ms: Math.round(performance.now() - t0), source: r.response.inferenceSource, json: JSON.parse(r.response.text()), grounding: summarizeGrounding(r.response) };
  } catch (e) { out.schemaPlusGrounding = { ok: false, error: String(e?.message || e) }; }
  // Attempt B: grounding + JSON requested in the prompt (fallback path).
  try {
    const m = getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: { model, tools: [{ googleSearch: {} }] } });
    const t0 = performance.now();
    const r = await m.generateContent(`${T5_PROMPT(sample)}\nRespond with ONLY a JSON object: {"steps":[{"n":1,"instruction":"...","target_label":"..."}],"caution":"...","sources":[{"title":"...","url":"..."}]}`);
    const txt = r.response.text();
    const json = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
    out.promptJsonPlusGrounding = { ok: true, ms: Math.round(performance.now() - t0), source: r.response.inferenceSource, json, grounding: summarizeGrounding(r.response) };
  } catch (e) { out.promptJsonPlusGrounding = { ok: false, error: String(e?.message || e) }; }
  return out;
}

function summarizeGrounding(response) {
  const g = response.candidates?.[0]?.groundingMetadata;
  if (!g) return null;
  return {
    queries: g.webSearchQueries,
    chunks: (g.groundingChunks || []).slice(0, 4).map(c => ({ title: c.web?.title, uri: c.web?.uri })),
    hasSearchEntryPoint: Boolean(g.searchEntryPoint?.renderedContent),
  };
}
