// One entry point for every AI task. Enforces the routing table (tasks.ts) at runtime:
//  • ONLY_ON_DEVICE tasks pre-flight Chrome's LanguageModel (the SDK would otherwise silently use the
//    cloud when the API is missing; DECISIONS "SDK quirk") and assert inferenceSource afterwards.
//  • Every task that can reach the cloud passes its exact payload through assertRedacted() first,
//    and the payload is returned as `sent` for the "What was sent" panel.
//  • Structured output is zod-validated; one retry, then a typed error the UI degrades on.
//  • Grounded tasks fall back to an ungrounded call on quota errors (Spark plan, D6).
import { getGenerativeModel, InferenceMode, InferenceSource, type AI, type GenerativeModel } from 'firebase/ai';
import type { z } from 'zod';
import { assertRedacted } from '../privacy/redact';
import { DEFAULT_RC, type RcValues } from '../config/defaults';
import { TASKS, type TaskId, type TaskSpec } from './tasks';
import { cloudJsonSchema, onDeviceJsonSchema } from './schemas';

export type Part = { text: string } | { inlineData: { mimeType: 'image/png' | 'image/jpeg'; data: string } };
export type Source = 'on_device' | 'in_cloud';

export interface RunOptions {
  /** Output language for tasks that answer the user directly (T5, T7). */
  language?: string;
  /** Exact values allowed through the redaction guard (Verify's single entity). */
  allow?: string[];
}

export interface RunResult<T> {
  task: TaskId; data: T; source: Source; ms: number;
  /** Exact cloud payload (null when nothing left the device). */
  sent: { model: string; grounded: boolean; text: string } | null;
  grounded: boolean;
}

export class DeviceAiUnavailable extends Error {
  constructor(public readonly availability: string) { super(`On-device AI not ready (${availability})`); this.name = 'DeviceAiUnavailable'; }
}
export class TaskOutputError extends Error { constructor(msg: string) { super(msg); this.name = 'TaskOutputError'; } }

interface Runtime { ai: AI; rc: () => RcValues; onRun?: (r: RunResult<unknown>) => void }
let rt: Runtime | null = null;
export function configureAi(runtime: Runtime) { rt = runtime; models.clear(); }
const runtime = () => { if (!rt) throw new Error('configureAi() not called'); return rt; };

// ---------- on-device availability ----------
type Expected = { type: 'text' | 'image'; languages?: string[] };
const textOnly = (outLang = 'en', inLang = 'en'): { expectedInputs: Expected[]; expectedOutputs: Expected[] } =>
  ({ expectedInputs: [{ type: 'text', languages: [inLang] }], expectedOutputs: [{ type: 'text', languages: [outLang] }] });
const imageAndText = (): { expectedInputs: Expected[]; expectedOutputs: Expected[] } =>
  ({ expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] });

type LM = { availability(o?: unknown): Promise<string> };
const lm = () => (globalThis as unknown as { LanguageModel?: LM }).LanguageModel;

/** 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'no_api' */
export async function deviceAiStatus(image = true): Promise<string> {
  const api = lm();
  if (!api) return 'no_api';
  try { return await api.availability(image ? imageAndText() : textOnly()); } catch { return 'unavailable'; }
}

// ---------- model instances (one per task/mode, created lazily) ----------
interface Built { model: GenerativeModel; promptOptions?: { responseConstraint: object; signal?: AbortSignal }; queue: Promise<unknown>; cloudModel: string }
const models = new Map<string, Built>();

function build(task: TaskSpec, mode: InferenceMode, grounded: boolean, lang: string): Built {
  const key = `${task.id}|${mode}|${grounded}|${lang}`;
  const hit = models.get(key);
  if (hit) return hit;
  const { ai, rc } = runtime();
  const cloudModel = rc().cloud_model;
  const usesDevice = mode !== InferenceMode.ONLY_IN_CLOUD && task.onDevice;
  // The SDK keeps a reference to promptOptions and passes it to session.prompt(); we set a fresh
  // AbortSignal on it per call (D4).
  const promptOptions = usesDevice ? { responseConstraint: onDeviceJsonSchema(task.output) } : undefined;
  const model = getGenerativeModel(ai, {
    mode,
    ...(usesDevice && task.onDevice ? {
      onDeviceParams: {
        createOptions: { ...(task.onDevice.image ? imageAndText() : textOnly(lang)), initialPrompts: task.onDevice.initialPrompts },
        promptOptions,
      },
    } : {}),
    inCloudParams: {
      model: cloudModel,
      ...(grounded
        ? { tools: [{ googleSearch: {} }] } // JSON is requested in the prompt when grounding (safe with tools)
        : { generationConfig: { responseMimeType: 'application/json', responseSchema: cloudJsonSchema(task.output) as never } }),
    },
  });
  const built: Built = { model, promptOptions, queue: Promise.resolve(), cloudModel };
  models.set(key, built);
  return built;
}

/** Calls on one model are serialized: the SDK's createSession() destroys the previous session (D4). */
function serialized<T>(b: Built, fn: () => Promise<T>): Promise<T> {
  const run = b.queue.then(fn, fn);
  b.queue = run.catch(() => undefined);
  return run;
}

let groundingBlockedUntil = 0;
const isQuotaError = (e: unknown) => /\b(429|403)\b|quota|RESOURCE_EXHAUSTED|billing/i.test(String((e as Error)?.message ?? e));

function parseJson(text: string): unknown {
  try { return JSON.parse(text); } catch {
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a >= 0 && b > a) return JSON.parse(text.slice(a, b + 1));
    throw new TaskOutputError('Model did not return JSON');
  }
}

/** Download / warm the on-device model. Must be called from a user gesture the first time. */
export async function initDeviceModel(onProgress?: (fraction: number) => void): Promise<void> {
  const b = build(TASKS.screen_triage, InferenceMode.ONLY_ON_DEVICE, false, 'en');
  await b.model.initializeDeviceModel(onProgress);
}

/**
 * Run one AI task from the routing table.
 * @param parts On-device tasks may include one PNG/JPEG part (T1). Cloud tasks: text only.
 */
export async function runTask<Id extends TaskId>(
  id: Id, parts: Part[] | string, opts: RunOptions = {},
): Promise<RunResult<z.infer<(typeof TASKS)[Id]['output']>>> {
  type Out = z.infer<(typeof TASKS)[Id]['output']>;
  const task = TASKS[id] as TaskSpec;
  const rc = runtime().rc();
  const lang = opts.language ?? 'en';
  const mode = task.routeByLanguage ? task.routeByLanguage(lang, rc.supported_ondevice_languages) : task.mode;
  const list: Part[] = typeof parts === 'string' ? [{ text: parts }] : parts;
  const hasImage = list.some((p) => 'inlineData' in p);
  const t0 = performance.now();

  if (mode === InferenceMode.ONLY_ON_DEVICE) {
    // Pre-flight: never let a private task reach the SDK when Nano isn't ready.
    const status = await deviceAiStatus(Boolean(task.onDevice?.image));
    if (status !== 'available') throw new DeviceAiUnavailable(status);
  } else {
    // Anything that MAY reach the cloud: text only, and redacted.
    if (hasImage) throw new Error(`${task.code}: images never go to the cloud`);
  }

  const promptText = list.map((p) => ('text' in p ? p.text : '')).join('\n');
  const mayLeave = mode !== InferenceMode.ONLY_ON_DEVICE;
  if (mayLeave) assertRedacted(promptText, { allow: opts.allow });

  const attempt = async (grounded: boolean): Promise<RunResult<Out>> => {
    const b = build(task, mode, grounded, lang);
    const text = grounded
      ? `${promptText}\n\nRespond with ONLY a JSON object matching this JSON Schema:\n${JSON.stringify(cloudJsonSchema(task.output))}`
      : promptText;
    const req: Part[] = mayLeave ? [{ text }] : list;
    const call = async () => {
      if (b.promptOptions) b.promptOptions.signal = AbortSignal.timeout(task.onDevice?.timeoutMs ?? 20_000);
      const res = await b.model.generateContent(req as never, { timeout: 30_000 });
      return res.response;
    };
    let lastErr: unknown;
    for (let i = 0; i < 2; i++) { // one retry on invalid output
      const response = await serialized(b, call);
      const source: Source = response.inferenceSource === InferenceSource.ON_DEVICE ? 'on_device' : 'in_cloud';
      if (mode === InferenceMode.ONLY_ON_DEVICE && source !== 'on_device') throw new Error(`${task.code} privacy violation: ran ${source}`);
      try {
        let data = task.output.parse(parseJson(response.text())) as Out;
        // Ungrounded model-cited URLs are unreliable (Phase 0): drop them; the UI adds curated sources.
        if (!grounded && data && typeof data === 'object' && 'sources' in (data as object)) data = { ...(data as object), sources: [] } as Out;
        return {
          task: id, data, source, ms: Math.round(performance.now() - t0), grounded,
          sent: source === 'in_cloud' ? { model: b.cloudModel, grounded, text } : null,
        };
      } catch (e) { lastErr = e; }
    }
    throw new TaskOutputError(`${task.code}: invalid output after retry (${String((lastErr as Error)?.message ?? lastErr).slice(0, 120)})`);
  };

  const ungrounded = async () => {
    try { return await attempt(false); } catch (e) {
      if (!isQuotaError(e)) throw e;
      await new Promise((r) => setTimeout(r, 1500)); // free-tier rate limit: one gentle retry
      return attempt(false);
    }
  };
  let result: RunResult<Out>;
  if (task.grounding && rc.features.grounding && mode === InferenceMode.ONLY_IN_CLOUD && Date.now() > groundingBlockedUntil) {
    try { result = await attempt(true); } catch (e) {
      if (!isQuotaError(e)) throw e;
      groundingBlockedUntil = Date.now() + 10 * 60_000; // Spark plan: grounding has no quota (D6); don't retry it for 10 min
      result = await ungrounded();
    }
  } else {
    result = await ungrounded();
  }
  runtime().onRun?.(result as RunResult<unknown>);
  return result;
}

export { DEFAULT_RC };
