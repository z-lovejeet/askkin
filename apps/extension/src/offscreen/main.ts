// Offscreen document = the always-on AI host (SPEC B6). Firebase app + App Check + AI Logic live here
// so Scam Shield (T2–T4, and Verify T6) works with the side panel closed. Phase 0 verified the Prompt
// API and Firebase hybrid inference both work in this context.
import { getToken } from 'firebase/app-check';
import { initKin } from '@askkin/shared/firebase';
import { checkAction, checkMessage, checkPage, deviceAiStatus, localizeLines, verifyEntity } from '@askkin/shared';
import { sendRequest } from '@askkin/shared/family';
import { currentUser, getFamilyLink } from '../lib/family';
import { getLang } from '../lib/settings';
import { env } from '../lib/env';
import type { OffscreenStatus, ToOffscreen } from '../lib/messages';

const kin = initKin(env, { context: 'extension' });
let appCheck: OffscreenStatus['appCheck'] = 'pending';
const lastAlert: Record<string, number> = {};
getToken(kin.appCheck).then(() => (appCheck = 'ok'), () => (appCheck = 'error'));

// Keep Gemini Nano loaded so the first Scam Shield check isn't a ~20 s cold start (D13).
let warm: unknown = null;
(async () => {
  const LM = (globalThis as unknown as { LanguageModel?: { create(o: unknown): Promise<unknown> } }).LanguageModel;
  if (LM && (await deviceAiStatus(false)) === 'available') warm = await LM.create({ expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] }).catch(() => null);
})();
void warm;

async function handle(msg: ToOffscreen): Promise<unknown> {
  if (msg.type === 'status') {
    // Answer from cached Remote Config immediately; refresh in the background (content scripts wait on this).
    const rc = kin.rcValues(); void kin.refreshRc();
    return { deviceAi: await deviceAiStatus(true), appCheck, thresholds: { pause: rc.pause_threshold, badge: rc.badge_threshold, popup: rc.popup_prefilter }, cloudModel: rc.cloud_model } satisfies OffscreenStatus;
  }
  if (msg.type === 'family-alert') {
    // Tell the family a scam was paused/flagged: scenario line only, never page or message content.
    const link = await getFamilyLink();
    const user = link ? await currentUser(kin.auth) : null;
    if (!link || !user || user.uid !== link.uid) return { sent: false };
    const key = `${msg.kind}:${msg.scenario}`;
    if (Date.now() - (lastAlert[key] ?? 0) < 10 * 60_000) return { sent: false, throttled: true };
    lastAlert[key] = Date.now();
    await sendRequest(kin.db, link.fid, link.uid, {
      type: msg.kind === 'pause' ? 'pause_event' : 'message_flag', scenario: msg.scenario.slice(0, 40) || 'other', risk: msg.risk,
      redactedSummary: msg.kind === 'pause' ? `Kin Guard paused a likely scam. ${msg.line}` : `A message looked like a scam: ${msg.line}`, appGuess: '', language: await getLang(),
    });
    return { sent: true };
  }
  switch (msg.op) {
    case 'page': return checkPage(msg.signals);
    case 'message': return checkMessage(msg);
    case 'action': return checkAction(msg.input);
    case 'verify': return verifyEntity(msg.entity, kin.rcValues().playbook);
    case 'localize': return localizeLines(msg.lines, msg.lang);
  }
}

chrome.runtime.onMessage.addListener((msg: ToOffscreen, _s, sendResponse) => {
  if (msg?.target !== 'offscreen') return false;
  handle(msg).then(sendResponse, (e) => sendResponse({ error: String((e as Error)?.message ?? e) }));
  return true;
});
