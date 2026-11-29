// =====================================================================================
// AskKin AI routing table — the single place that decides WHERE every AI task runs.
// (SPEC B7.1, engineering rule A9.1.) Each task declares: inference mode, input, output schema,
// and exactly what data may leave the device. ai/run.ts enforces these declarations at runtime.
// =====================================================================================
import { InferenceMode } from 'firebase/ai';
import type { z } from 'zod';
import {
  ActionRisk, GuidedSteps, Localized, MessageRisk, PageRisk, ReportDraft, ScreenTriage, VerifyResult, WeeklyDigest,
} from './schemas';
import { T1_INITIAL_PROMPTS, T2_T4_INITIAL_PROMPTS, T3_INITIAL_PROMPTS } from './prompts';

export type TaskId =
  | 'screen_triage' | 'page_scam_check' | 'message_check' | 'action_guard'
  | 'guided_steps' | 'verify_entity' | 'localize' | 'report_draft' | 'weekly_digest';

/** What may leave the device for this task. */
export type Leaves =
  | 'never'               // ONLY_ON_DEVICE: private screen/page/message content
  | 'redacted_text'       // cloud, but only text that passed assertRedacted()
  | 'single_entity'       // Verify: just the one domain / number / brand the user picked
  | 'redacted_if_cloud';  // on-device when the language is supported, else redacted text to cloud

type InitialPrompt = (typeof T1_INITIAL_PROMPTS)[number];

export interface TaskSpec<S extends z.ZodType = z.ZodType> {
  id: TaskId;
  code: `T${number}`;
  mode: InferenceMode;
  /** Optional language-based override (T7): returns the mode for a given target language. */
  routeByLanguage?: (lang: string, onDeviceLangs: string[]) => InferenceMode;
  input: string;
  output: S;
  leaves: Leaves;
  why: string;
  /** Try Google Search grounding first (falls back to curated sources on quota errors, D6). */
  grounding?: boolean;
  onDevice?: { image: boolean; initialPrompts: InitialPrompt[]; timeoutMs: number };
}

const spec = <S extends z.ZodType>(s: TaskSpec<S>) => s;

export const TASKS = {
  screen_triage: spec({
    id: 'screen_triage', code: 'T1', mode: InferenceMode.ONLY_ON_DEVICE,
    input: 'Screenshot PNG (≤1280 px wide) + local OCR text', output: ScreenTriage, leaves: 'never',
    why: 'The screenshot can show bank pages and private chats. Multimodal Nano reads it on the device; nothing is uploaded.',
    onDevice: { image: true, initialPrompts: T1_INITIAL_PROMPTS, timeoutMs: 30_000 },
  }),
  page_scam_check: spec({
    id: 'page_scam_check', code: 'T2', mode: InferenceMode.ONLY_ON_DEVICE,
    input: 'Page text excerpt (≤1,200 tokens) + deterministic prefilter signals', output: PageRisk, leaves: 'never',
    why: 'Runs on every suspicious page load and must work offline and instantly; page text may be personal.',
    onDevice: { image: false, initialPrompts: T2_T4_INITIAL_PROMPTS, timeoutMs: 20_000 },
  }),
  message_check: spec({
    id: 'message_check', code: 'T3', mode: InferenceMode.ONLY_ON_DEVICE,
    input: 'One incoming message + sender display name + channel', output: MessageRisk, leaves: 'never',
    why: "Private chats and emails never leave the parent's laptop. Only prefiltered candidates reach the model.",
    onDevice: { image: false, initialPrompts: T3_INITIAL_PROMPTS, timeoutMs: 15_000 },
  }),
  action_guard: spec({
    id: 'action_guard', code: 'T4', mode: InferenceMode.ONLY_ON_DEVICE,
    input: 'Form field labels + page excerpt + arrival context (came from a message? new domain?)', output: ActionRisk, leaves: 'never',
    why: 'Decides the Pause card at the moment of payment/OTP entry: must be private, offline and fast.',
    onDevice: { image: false, initialPrompts: T2_T4_INITIAL_PROMPTS, timeoutMs: 15_000 },
  }),
  guided_steps: spec({
    id: 'guided_steps', code: 'T5', mode: InferenceMode.ONLY_IN_CLOUD, grounding: true,
    input: 'Redacted screen summary + on-screen labels + app/OS guess + question + language', output: GuidedSteps, leaves: 'redacted_text',
    why: 'Needs current, app-specific knowledge and any language (incl. Hindi). Gets only redacted text, never the screenshot.',
  }),
  verify_entity: spec({
    id: 'verify_entity', code: 'T6', mode: InferenceMode.ONLY_IN_CLOUD, grounding: true,
    input: '{ type: domain|phone|brand, value, claimed_brand }', output: VerifyResult, leaves: 'single_entity',
    why: 'Checking a link or number needs the web. Only that one entity is sent; an allowlist decides "official".',
  }),
  localize: spec({
    id: 'localize', code: 'T7', mode: InferenceMode.PREFER_ON_DEVICE,
    routeByLanguage: (lang, onDeviceLangs) => (onDeviceLangs.includes(lang) ? InferenceMode.PREFER_ON_DEVICE : InferenceMode.ONLY_IN_CLOUD),
    input: 'Short, already-redacted UI/explanation text + target language', output: Localized, leaves: 'redacted_if_cloud',
    why: 'Nano speaks en/es/ja/de/fr. Hindi and other Indian languages are routed to the cloud with redacted text only.',
    onDevice: { image: false, initialPrompts: [], timeoutMs: 15_000 },
  }),
  report_draft: spec({
    id: 'report_draft', code: 'T8', mode: InferenceMode.ONLY_IN_CLOUD,
    input: 'Scenario + redacted facts + country', output: ReportDraft, leaves: 'redacted_text',
    why: 'A longer, formal complaint draft benefits from the larger cloud model; facts are already redacted.',
  }),
  weekly_digest: spec({
    id: 'weekly_digest', code: 'T9', mode: InferenceMode.ONLY_IN_CLOUD,
    input: "Last 7 days of the family's redacted request docs (child's PWA)", output: WeeklyDigest, leaves: 'redacted_text',
    why: "Runs in the child's phone browser (no Nano on mobile Chrome); input is already-redacted Firestore data.",
  }),
} as const satisfies Record<TaskId, TaskSpec>;

export const PRIVATE_TASKS = (Object.values(TASKS) as TaskSpec[]).filter((t) => t.leaves === 'never').map((t) => t.id);
