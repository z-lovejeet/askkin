import { describe, expect, it } from 'vitest';
import { InferenceMode } from 'firebase/ai';
import { TASKS, PRIVATE_TASKS, type TaskSpec } from './tasks';
import { onDeviceJsonSchema, cloudJsonSchema, ScreenTriage } from './schemas';

const all = Object.values(TASKS) as TaskSpec[];

describe('routing table invariants (A9.1, A9.2)', () => {
  it('has the nine tasks T1..T9', () => expect(all.map((t) => t.code)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9']));
  it('every private task is ONLY_ON_DEVICE and declares that nothing leaves', () => {
    expect(PRIVATE_TASKS).toEqual(['screen_triage', 'page_scam_check', 'message_check', 'action_guard']);
    for (const t of all.filter((t) => t.leaves === 'never')) expect(t.mode).toBe(InferenceMode.ONLY_ON_DEVICE);
  });
  it('only T1 takes an image, and it is on-device only', () => {
    expect(all.filter((t) => t.onDevice?.image).map((t) => t.code)).toEqual(['T1']);
  });
  it('uses at least three distinct inference modes', () => {
    const modes = new Set(all.map((t) => t.mode));
    expect(modes.size).toBeGreaterThanOrEqual(3);
  });
  it('T7 routes Hindi to the cloud and English on-device', () => {
    const langs = ['en', 'es', 'ja', 'de', 'fr'];
    expect(TASKS.localize.routeByLanguage!('hi', langs)).toBe(InferenceMode.ONLY_IN_CLOUD);
    expect(TASKS.localize.routeByLanguage!('en', langs)).toBe(InferenceMode.PREFER_ON_DEVICE);
  });
  it('every task explains why it runs where it runs', () => { for (const t of all) expect(t.why.length).toBeGreaterThan(20); });
});

describe('JSON schemas generated from zod', () => {
  it('on-device schema keeps string limits (prevents runaway generation, D3)', () => {
    const s = JSON.stringify(onDeviceJsonSchema(ScreenTriage));
    expect(s).toContain('"maxLength":280');
    expect(s).not.toContain('$schema');
  });
  it('cloud schema is OpenAPI-safe', () => {
    const s = JSON.stringify(cloudJsonSchema(ScreenTriage));
    expect(s).not.toContain('additionalProperties');
    expect(s).toContain('"enum"');
  });
});
