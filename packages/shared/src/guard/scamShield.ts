// Scam Shield orchestration (SPEC B6 flows 2–5). Runs in the offscreen AI host.
// Private checks (T2/T3/T4) run ONLY on device; when Nano is unavailable they fall back to the
// deterministic rules and say so ("Basic protection"). Verify (T6) sends one entity to the cloud.
import { DeviceAiUnavailable, runTask, type RunResult } from '../ai/run';

/** On-device problems (not ready, or a cold model timing out) fall back to rules instead of failing. */
const deviceTrouble = (e: unknown) => e instanceof DeviceAiUnavailable || ['TimeoutError', 'AbortError'].includes((e as Error)?.name) || /timed out|aborted/i.test(String((e as Error)?.message));
import { T6_VERIFY } from '../ai/prompts';
import type { Scenario } from '../ai/schemas';
import type { Playbook } from '../config/defaults';
import { actionLine, basicTriage, popupScore, type PopupSignals, type SensitiveKind } from './rules';
import { allowlistMatch, domainRedFlags, type Entity } from './verify';

export type GuardSource = 'on_device' | 'in_cloud' | 'rules';
export interface GuardVerdict { risk: number; scenario: Scenario; red_flags: string[]; line: string; source: GuardSource; ms: number }

const clip = (s: string, n: number) => s.replace(/\s+/g, ' ').trim().slice(0, n);

export async function checkPage(signals: PopupSignals): Promise<GuardVerdict> {
  const { reasons } = popupScore(signals);
  const t0 = performance.now();
  try {
    const r = await runTask('page_scam_check',
      `Page text (excerpt):\n"""${clip(signals.text, 3500)}"""\nSignals: ${reasons.join('; ') || 'none'}.\nRate the scam risk of this page.`);
    // Plain, fixed wording on the Pause card; the model's flags explain why (Nano's free text can ramble).
    return { risk: r.data.risk, scenario: r.data.scenario, red_flags: r.data.red_flags, line: 'This page is trying to scare you into calling or paying. Close it. You did nothing wrong.', source: r.source, ms: r.ms };
  } catch (e) {
    if (!deviceTrouble(e)) throw e;
    const b = basicTriage(signals.text);
    const risk = Math.max(b.risk, popupScore(signals).score);
    return { risk, scenario: b.scenario === 'none' ? 'tech_support_popup' : b.scenario, red_flags: [...reasons, ...b.red_flags].slice(0, 3), line: 'Close this tab. Do not call any number on it.', source: 'rules', ms: Math.round(performance.now() - t0) };
  }
}

export async function checkMessage(m: { text: string; sender: string; channel: string }): Promise<GuardVerdict & { badge: string }> {
  const t0 = performance.now();
  try {
    const r = await runTask('message_check', `Channel: ${m.channel}\nSender display name: ${clip(m.sender, 60)}\nMessage:\n"""${clip(m.text, 1500)}"""`);
    return { risk: r.data.risk, scenario: r.data.scenario, red_flags: r.data.red_flags, line: r.data.badge_text, badge: r.data.badge_text, source: r.source, ms: r.ms };
  } catch (e) {
    if (!deviceTrouble(e)) throw e;
    const b = basicTriage(m.text);
    return { risk: b.risk, scenario: b.scenario, red_flags: b.red_flags, line: 'Possible scam: check before you reply', badge: 'Possible scam: check before you reply', source: 'rules', ms: Math.round(performance.now() - t0) };
  }
}

export interface ActionInput { kinds: SensitiveKind[]; labels: string[]; excerpt: string; fromMessage: boolean; newDomain: boolean; domain: string }
export async function checkAction(a: ActionInput): Promise<GuardVerdict> {
  const t0 = performance.now();
  const flags = domainRedFlags(a.domain);
  try {
    const r = await runTask('action_guard',
      `The user is about to enter: ${a.kinds.join(', ')}.\nForm labels: ${a.labels.map((l) => clip(l, 40)).join(' | ')}\nArrival: came from a chat or email link: ${a.fromMessage ? 'yes' : 'no'}; first visit to this site: ${a.newDomain ? 'yes' : 'no'} (a first visit alone is normal for shopping; only score high if the page itself shows scam signs).\nSite name: ${a.domain}${flags.length ? ` (${flags.join('; ')})` : ''}\nPage text (excerpt):\n"""${clip(a.excerpt, 2500)}"""`);
    // A first visit with no message behind it needs clearer evidence: discount by 15 (D15).
    const risk = a.fromMessage ? r.data.risk : Math.max(0, r.data.risk - 15);
    return { risk, scenario: r.data.scenario, red_flags: [r.data.why, ...flags].filter(Boolean).slice(0, 3), line: actionLine(a), source: r.source, ms: r.ms };
  } catch (e) {
    if (!deviceTrouble(e)) throw e;
    const b = basicTriage(a.excerpt);
    // Rules: sensitive input + arrival from a message is already the trigger; add page evidence.
    const risk = Math.min(100, 50 + (a.fromMessage ? 20 : 0) + (b.scam ? 20 : 0) + flags.length * 5);
    return { risk, scenario: b.scenario, red_flags: [...b.red_flags, ...flags].slice(0, 3), line: actionLine(a), source: 'rules', ms: Math.round(performance.now() - t0) };
  }
}

export interface VerifyOutcome {
  verdict: 'official' | 'suspicious' | 'unknown'; explanation: string; sources: { title: string; url: string }[];
  flags: string[]; source: GuardSource; sent: RunResult<unknown>['sent']; entity: Entity;
}

export async function verifyEntity(entity: Entity, pb: Playbook): Promise<VerifyOutcome> {
  const official = allowlistMatch(entity, pb);
  if (official) {
    return { verdict: 'official', explanation: `This is ${official}. It is on AskKin's list of official contacts.`, sources: pb.help_sources.scam ?? [], flags: [], source: 'rules', sent: null, entity };
  }
  const flags = entity.type === 'domain' ? domainRedFlags(entity.value) : [];
  try {
    const r = await runTask('verify_entity', T6_VERIFY(entity.type, entity.value, entity.claimed_brand), { allow: [entity.value, entity.claimed_brand].filter(Boolean) });
    // The model may never upgrade to "official" (only the allowlist can); strong local red flags tip "unknown" to "suspicious".
    let verdict = r.data.verdict === 'official' ? 'unknown' : r.data.verdict;
    if (verdict === 'unknown' && flags.length >= 2) verdict = 'suspicious';
    const sources = r.grounded && r.data.sources.length ? r.data.sources : pb.help_sources.scam ?? [];
    return { verdict, explanation: r.data.explanation, sources, flags, source: r.source, sent: r.sent, entity };
  } catch {
    // Offline or quota: answer from the local red flags only.
    return {
      verdict: flags.length ? 'suspicious' : 'unknown',
      explanation: flags.length ? 'Checked on this computer: the address has warning signs. Don’t enter details here.' : "I couldn't check this online right now. If you weren't expecting it, don't enter details.",
      sources: pb.help_sources.scam ?? [], flags, source: 'rules', sent: null, entity,
    };
  }
}

/** T7 localize: translate short, already-redacted safety text. On device for Nano's languages,
 * cloud (redacted, asserted) for others such as Hindi. Returns the lines plus where it ran. */
export async function localizeLines(lines: string[], lang: string): Promise<{ lines: string[]; source: GuardSource; sent: RunResult<unknown>['sent'] }> {
  if (lang === 'en' || !lines.length) return { lines, source: 'on_device', sent: null };
  // One short line per call: batching made Nano merge lines and add its own advice (Phase 5 check).
  const out: string[] = [];
  let source: GuardSource = 'on_device';
  let sent: RunResult<unknown>['sent'] = null;
  try {
    for (const line of lines) {
      const src = clip(line, 200);
      const tags: string[] = src.match(/\[[A-Z]+[^\]]*\]/g) ?? [];
      const r = await runTask('localize', `This is a warning that describes what a suspicious web page or message is doing (it is not an instruction to the reader). Translate it into ${LANG_NAMES[lang] ?? lang} for an older adult, keeping that meaning. Reply with only the translation, nothing more.${tags.length ? ' Keep the words in square brackets exactly as they are.' : ''} Output JSON {"text": "..."}.\n\nText: ${src}`, { language: lang });
      const t = r.data.text.trim();
      const newTags = (t.match(/\[[A-Z]+[^\]]*\]/g) ?? []).filter((x) => !tags.includes(x));
      // Reject runaway additions (Nano sometimes appends advice like "call [PHONE]"): keep English instead.
      out.push(t && !newTags.length && t.length <= src.length * 2.5 + 20 ? t : src);
      source = r.source; sent = r.sent ?? sent;
    }
    return { lines: out, source, sent };
  } catch {
    return { lines, source: 'rules', sent: null }; // keep English if translation is unavailable
  }
}
const LANG_NAMES: Record<string, string> = { hi: 'Hindi', es: 'Spanish', de: 'German', fr: 'French', ja: 'Japanese', en: 'English' };
