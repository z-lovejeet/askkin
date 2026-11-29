// Offscreen document = the always-on AI host (SPEC B6). Firebase app + App Check + AI Logic live here
// so Scam Shield (T2–T4) works even when the side panel is closed. Phase 0 verified the Prompt API
// and Firebase hybrid inference both work in this context.
import { getToken } from 'firebase/app-check';
import { initKin } from '@askkin/shared/firebase';
import { deviceAiStatus } from '@askkin/shared';
import { env } from '../lib/env';
import type { OffscreenStatus, ToOffscreen } from '../lib/messages';

const kin = initKin(env, { context: 'extension' });
let appCheck: OffscreenStatus['appCheck'] = 'pending';
getToken(kin.appCheck).then(() => (appCheck = 'ok'), () => (appCheck = 'error'));

chrome.runtime.onMessage.addListener((msg: ToOffscreen, _s, sendResponse) => {
  if (msg?.target !== 'offscreen') return false;
  if (msg.type === 'status') {
    (async () => {
      const rc = await kin.refreshRc();
      const status: OffscreenStatus = {
        deviceAi: await deviceAiStatus(true), appCheck,
        thresholds: { pause: rc.pause_threshold, badge: rc.badge_threshold, popup: rc.popup_prefilter }, cloudModel: rc.cloud_model,
      };
      sendResponse(status);
    })();
    return true;
  }
  return false;
});
