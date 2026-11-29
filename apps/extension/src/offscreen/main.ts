// Offscreen document = the always-on AI host (SPEC B6). Firebase app + App Check + AI Logic live here
// so Scam Shield (T2–T4, and Verify T6) works with the side panel closed. Phase 0 verified the Prompt
// API and Firebase hybrid inference both work in this context.
import { getToken } from 'firebase/app-check';
import { initKin } from '@askkin/shared/firebase';
import { checkAction, checkMessage, checkPage, deviceAiStatus, verifyEntity } from '@askkin/shared';
import { env } from '../lib/env';
import type { OffscreenStatus, ToOffscreen } from '../lib/messages';

const kin = initKin(env, { context: 'extension' });
let appCheck: OffscreenStatus['appCheck'] = 'pending';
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
    const rc = await kin.refreshRc();
    return { deviceAi: await deviceAiStatus(true), appCheck, thresholds: { pause: rc.pause_threshold, badge: rc.badge_threshold, popup: rc.popup_prefilter }, cloudModel: rc.cloud_model } satisfies OffscreenStatus;
  }
  switch (msg.op) {
    case 'page': return checkPage(msg.signals);
    case 'message': return checkMessage(msg);
    case 'action': return checkAction(msg.input);
    case 'verify': return verifyEntity(msg.entity, kin.rcValues().playbook);
  }
}

chrome.runtime.onMessage.addListener((msg: ToOffscreen, _s, sendResponse) => {
  if (msg?.target !== 'offscreen') return false;
  handle(msg).then(sendResponse, (e) => sendResponse({ error: String((e as Error)?.message ?? e) }));
  return true;
});
