// Output schemas for every AI task (SPEC B7.2). Written once in zod; the JSON Schema sent to the
// model (on-device `responseConstraint`, cloud `responseSchema`) is generated from the same source.
// Every string has a max length: without it Gemini Nano can run away (DECISIONS D3).
import { z } from 'zod';

export const SCENARIOS = [
  'tech_support_popup', 'digital_arrest', 'kyc_update', 'job_fee', 'parcel_customs', 'refund_overpayment',
  'investment', 'lottery_prize', 'romance', 'family_emergency', 'remote_access', 'other', 'none',
] as const;
export const Scenario = z.enum(SCENARIOS);
export type Scenario = z.infer<typeof Scenario>;

const risk = z.number().int().min(0).max(100);
const source = z.object({ title: z.string().max(120), url: z.string().max(300) });

export const ScreenTriage = z.object({
  kind: z.enum(['scam_alert', 'error', 'how_to', 'unknown']),
  risk,
  scenario: Scenario,
  red_flags: z.array(z.string().max(80)).max(4),
  app_guess: z.string().max(40),
  os_guess: z.enum(['windows', 'macos', 'chromeos', 'linux', 'unknown']),
  plain_summary: z.string().max(280),
  suggested_question: z.string().max(120),
  /** Clickable labels exactly as written on screen (buttons, menu items). Never names or message text.
   * These, not raw OCR, are what T5 may reference, so chat contents never reach the cloud. */
  ui_labels: z.array(z.string().max(40)).max(12),
});
export type ScreenTriage = z.infer<typeof ScreenTriage>;

export const PageRisk = z.object({
  risk, scenario: Scenario, red_flags: z.array(z.string().max(80)).max(4), instruction: z.string().max(140),
});
export type PageRisk = z.infer<typeof PageRisk>;

export const MessageRisk = z.object({
  risk, scenario: Scenario, red_flags: z.array(z.string().max(80)).max(3), badge_text: z.string().max(60),
});
export type MessageRisk = z.infer<typeof MessageRisk>;

export const ActionRisk = z.object({
  risk, scenario: Scenario,
  sensitive_action: z.enum(['otp', 'card', 'upi', 'bank_transfer', 'gift_card', 'crypto', 'remote_access_download', 'login', 'other']),
  why: z.string().max(160),
});
export type ActionRisk = z.infer<typeof ActionRisk>;

export const GuidedSteps = z.object({
  steps: z.array(z.object({ n: z.number().int().min(1).max(7), instruction: z.string().max(140), target_label: z.string().max(40).optional() })).min(1).max(7),
  caution: z.string().max(200).optional(),
  // Model-cited sources are only kept when the call was grounded (DECISIONS D6).
  sources: z.array(source).max(3),
});
export type GuidedSteps = z.infer<typeof GuidedSteps>;

export const VerifyResult = z.object({
  verdict: z.enum(['official', 'suspicious', 'unknown']),
  explanation: z.string().max(300),
  sources: z.array(source).max(4),
});
export type VerifyResult = z.infer<typeof VerifyResult>;

export const Localized = z.object({ text: z.string().max(1200) });
export type Localized = z.infer<typeof Localized>;

export const ReportDraft = z.object({
  portal_name: z.string().max(80), portal_url: z.string().max(200), helpline: z.string().max(40).optional(),
  body: z.string().max(1200), evidence_checklist: z.array(z.string().max(120)).max(8),
});
export type ReportDraft = z.infer<typeof ReportDraft>;

export const WeeklyDigest = z.object({
  summary: z.string().max(400), topics: z.array(z.string().max(60)).max(8), tips: z.array(z.string().max(160)).max(3),
});
export type WeeklyDigest = z.infer<typeof WeeklyDigest>;

type Json = Record<string, unknown>;
/** JSON Schema for Chrome's Prompt API `responseConstraint` (keeps maxLength/maxItems/enums). */
export function onDeviceJsonSchema(schema: z.ZodType): Json {
  return strip(z.toJSONSchema(schema, { target: 'draft-7', io: 'output' }) as Json, false);
}
/** Schema for the Gemini API `responseSchema` (OpenAPI subset: no $schema/additionalProperties). */
export function cloudJsonSchema(schema: z.ZodType): Json {
  return strip(z.toJSONSchema(schema, { target: 'openapi-3.0', io: 'output' }) as Json, true);
}
function strip(node: unknown, cloud: boolean): Json {
  if (Array.isArray(node)) return node.map((n) => strip(n, cloud)) as unknown as Json;
  if (!node || typeof node !== 'object') return node as Json;
  const out: Json = {};
  for (const [k, v] of Object.entries(node as Json)) {
    if (k === '$schema' || k === 'additionalProperties') continue;
    if (cloud && (k === 'maxLength' || k === 'minLength' || k === 'pattern')) continue;
    out[k] = strip(v, cloud);
  }
  return out;
}
