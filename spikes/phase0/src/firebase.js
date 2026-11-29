// Phase 0 spike: Firebase app + App Check (debug) + AI Logic, shared by the web page and extension pages.
import { initializeApp } from 'firebase/app';
import { initializeAppCheck, CustomProvider, getToken } from 'firebase/app-check';
import { getAI, GoogleAIBackend } from 'firebase/ai';

const env = import.meta.env;
export const hasRealConfig = Boolean(env.VITE_FB_API_KEY && env.VITE_FB_PROJECT_ID && env.VITE_FB_APP_ID);

// On-device-only tests need no real project: ONLY_ON_DEVICE never contacts the backend
// (as long as a ChromeAdapter exists, which we assert separately).
const config = hasRealConfig
  ? {
      apiKey: env.VITE_FB_API_KEY,
      authDomain: env.VITE_FB_AUTH_DOMAIN,
      projectId: env.VITE_FB_PROJECT_ID,
      storageBucket: env.VITE_FB_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FB_MESSAGING_SENDER_ID,
      appId: env.VITE_FB_APP_ID,
    }
  : { apiKey: 'placeholder-on-device-only', projectId: 'placeholder', appId: '1:000000000000:web:0000000000000000' };

export const app = initializeApp(config);

export let appCheck = null;
if (hasRealConfig) {
  // Debug provider: the SDK exchanges this registered debug token instead of calling the provider.
  if (env.VITE_APPCHECK_DEBUG_TOKEN) self.FIREBASE_APPCHECK_DEBUG_TOKEN = env.VITE_APPCHECK_DEBUG_TOKEN;
  // CustomProvider has a no-op initialize(), unlike reCAPTCHA providers which inject a remote
  // script (blocked by MV3 CSP). In debug mode its getToken is never called.
  appCheck = initializeAppCheck(app, {
    provider: new CustomProvider({ getToken: () => Promise.reject(new Error('No attestation provider in this context')) }),
    isTokenAutoRefreshEnabled: true,
  });
}

export const ai = getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: false });

export async function appCheckProbe() {
  if (!appCheck) return { ok: false, skipped: 'no Firebase config in .env yet' };
  const t0 = performance.now();
  try {
    const res = await getToken(appCheck, /* forceRefresh */ true);
    return { ok: Boolean(res.token), ms: Math.round(performance.now() - t0), tokenLength: res.token?.length ?? 0 };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}
