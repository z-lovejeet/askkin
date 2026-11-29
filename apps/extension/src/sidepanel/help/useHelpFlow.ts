// Help me flow (SPEC B6 key flow 1):
// capture (memory only) → local OCR → T1 screen_triage ON DEVICE → scam card | T5 guided_steps (cloud,
// redacted text only) → match target_labels to OCR boxes → arrows on the local screenshot.
// No Nano? Deterministic rules + explicit consent before any redacted text goes to the cloud (A9.2).
import { useCallback, useRef, useState } from 'react';
import {
  basicTriage, deviceAiStatus, matchLabel, redact, runTask, T5_GUIDED_STEPS, DeviceAiUnavailable,
  type Box, type GuidedSteps, type OcrWord, type RunResult, type ScreenTriage,
} from '@askkin/shared';
import { kin } from '../../lib/kin';
import { captureActiveTab, type Shot } from '../../lib/capture';
import { ocr } from '../../lib/ocr';
import { addHistory } from '../../lib/history';
import { LANGS, type Lang } from '../../lib/settings';

export type Stage = 'idle' | 'capture' | 'ocr' | 'triage' | 'consent' | 'steps' | 'scam' | 'help' | 'error';
export type Src = 'on_device' | 'in_cloud' | 'rules';
export interface Sent { model: string; grounded: boolean; text: string }
export interface StepView { n: number; instruction: string; target_label?: string; box: Box | null }
export interface HelpState {
  stage: Stage;
  shot?: Shot;
  words?: OcrWord[];
  triage?: { data: Pick<ScreenTriage, 'kind' | 'risk' | 'scenario' | 'red_flags' | 'plain_summary' | 'suggested_question' | 'app_guess' | 'os_guess' | 'ui_labels'>; source: Src; ms: number };
  steps?: { data: GuidedSteps; items: StepView[]; source: Src; sent: Sent | null; grounded: boolean; ms: number; curated: { title: string; url: string }[] };
  question?: string;
  error?: string;
  timings: Record<string, number>;
}

const topicFor = (app: string) => /print/i.test(app) ? 'printer' : /mail/i.test(app) ? 'gmail' : /chrome|browser/i.test(app) ? 'chrome' : 'general';

export function useHelpFlow(lang: Lang) {
  const [s, setS] = useState<HelpState>({ stage: 'idle', timings: {} });
  const run = useRef(0);
  const patch = (p: Partial<HelpState>) => setS((prev) => ({ ...prev, ...p, timings: { ...prev.timings, ...(p.timings ?? {}) } }));

  const reset = useCallback(() => { run.current++; setS({ stage: 'idle', timings: {} }); }, []);

  const askSteps = useCallback(async (state: HelpState, question: string, labels: string[]) => {
    const id = run.current;
    patch({ stage: 'steps', question });
    const t = state.triage!.data;
    // Build the cloud payload ONLY from redacted, non-personal text: Nano's neutral summary, its list of
    // clickable labels, the app/OS guess and the question. assertRedacted() in runTask re-checks it.
    const safeLabels = labels.map((l) => redact(l).text).filter((l) => !l.includes('[') && l.length <= 40).slice(0, 15);
    const prompt = `${T5_GUIDED_STEPS(LANGS[lang].name)}\n\nScreen: ${redact(t.plain_summary).text}\nOn-screen labels: ${safeLabels.join(' | ') || '(none)'}\nApp: ${redact(t.app_guess).text || 'unknown'}. OS: ${t.os_guess}.\nQuestion: ${redact(question).text}`;
    try {
      const r: RunResult<GuidedSteps> = await runTask('guided_steps', prompt, { language: lang });
      if (id !== run.current) return;
      const items = r.data.steps.map((st) => ({ ...st, box: st.target_label && state.words ? matchLabel(st.target_label, state.words)?.box ?? null : null }));
      const curated = kin.rcValues().playbook.help_sources[topicFor(t.app_guess)] ?? [];
      patch({ stage: 'help', steps: { data: r.data, items, source: r.source, sent: r.sent, grounded: r.grounded, ms: r.ms, curated }, timings: { steps: r.ms } });
      void addHistory({ kind: 'help', title: question, summary: t.plain_summary, source: r.source });
    } catch (e) {
      if (id !== run.current) return;
      patch({ stage: 'error', error: navigator.onLine ? `Couldn't get steps right now (${(e as Error).message}). Try again, or ask your family.` : "You're offline, so I can't fetch step-by-step help. Scam Shield still works. Try again when you're back online." });
    }
  }, [lang]);

  const start = useCallback(async () => {
    const id = ++run.current;
    try {
      patch({ stage: 'capture', error: undefined, steps: undefined, triage: undefined });
      const t0 = performance.now();
      const shot = await captureActiveTab();
      if (id !== run.current) return;
      patch({ stage: 'ocr', shot, timings: { capture: Math.round(performance.now() - t0) } });
      const o = await ocr(shot.blob);
      if (id !== run.current) return;
      patch({ stage: 'triage', words: o.words, timings: { ocr: o.ms } });

      const status = await deviceAiStatus(true);
      let state: HelpState;
      if (status === 'available') {
        const r = await runTask('screen_triage', [
          { inlineData: { mimeType: 'image/png', data: shot.base64 } },
          { text: `OCR text from the screen:\n"""${o.text.slice(0, 6000)}"""` },
        ]);
        state = { stage: 'triage', shot, words: o.words, triage: { data: r.data, source: 'on_device', ms: r.ms }, timings: {} };
        patch({ triage: state.triage, timings: { triage: r.ms } });
      } else {
        // Basic protection: deterministic rules only, nothing leaves the device.
        const b = basicTriage(o.text);
        const triage = {
          data: { kind: b.scam ? 'scam_alert' as const : 'unknown' as const, risk: b.risk, scenario: b.scenario, red_flags: b.red_flags, plain_summary: 'A screen on this computer.', suggested_question: 'What should I click here?', app_guess: '', os_guess: 'unknown' as const, ui_labels: [] },
          source: 'rules' as const, ms: 0,
        };
        state = { stage: 'triage', shot, words: o.words, triage, timings: {} };
        patch({ triage });
        if (!b.scam) { patch({ stage: 'consent' }); return; }
      }
      if (id !== run.current) return;
      const t = state.triage!.data;
      if (t.kind === 'scam_alert') {
        patch({ stage: 'scam' });
        void addHistory({ kind: 'scam', title: 'Fake alert spotted', summary: t.plain_summary, source: state.triage!.source });
        return;
      }
      await askSteps(state, t.suggested_question || 'What should I click here?', t.ui_labels);
    } catch (e) {
      if (id !== run.current) return;
      const msg = e instanceof DeviceAiUnavailable ? 'The helper on this computer is still getting ready.' : (e as Error).message;
      patch({ stage: 'error', error: msg });
    }
  }, [askSteps]);

  /** No-Nano path: after explicit consent, send a REDACTED OCR description (never the screenshot). */
  const consentAndAsk = useCallback(async () => {
    setS((cur) => {
      const lines = (cur.words ?? []).map((w) => w.text).join(' ');
      const summary = redact(lines.slice(0, 600)).text;
      const next: HelpState = { ...cur, triage: { ...cur.triage!, data: { ...cur.triage!.data, plain_summary: `Words on screen: ${summary}` } } };
      const labels = Array.from(new Set((cur.words ?? []).map((w) => w.text).filter((x) => x.length > 2 && x.length < 25))).slice(0, 15);
      void askSteps(next, 'What should I click here?', labels);
      return next;
    });
  }, [askSteps]);

  const askAgain = useCallback((q: string) => setS((cur) => { void askSteps(cur, q, cur.triage?.data.ui_labels ?? []); return cur; }), [askSteps]);

  return { state: s, start, reset, consentAndAsk, askAgain };
}
