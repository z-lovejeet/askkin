// Firebase bootstrap shared by the extension and the web app. Order matters: App Check first, then AI
// (Firebase AI Logic enforces App Check; A9.6). Extension pages can't load reCAPTCHA (MV3 CSP), so they
// use CustomProvider + a registered debug token from the gitignored .env (DECISIONS "App Check").
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, CustomProvider, ReCaptchaEnterpriseProvider, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { fetchAndActivate, getRemoteConfig, getValue, type RemoteConfig } from 'firebase/remote-config';
import { configureAi, type RunResult } from '../ai/run';
import { DEFAULT_RC, parseRc, RC_DEFAULTS, type RcKey, type RcValues } from '../config/defaults';

export interface FirebaseEnv {
  VITE_FB_API_KEY?: string; VITE_FB_AUTH_DOMAIN?: string; VITE_FB_PROJECT_ID?: string; VITE_FB_STORAGE_BUCKET?: string;
  VITE_FB_MESSAGING_SENDER_ID?: string; VITE_FB_APP_ID?: string; VITE_RECAPTCHA_SITE_KEY?: string;
  VITE_RECAPTCHA_ENTERPRISE?: string; VITE_APPCHECK_DEBUG_TOKEN?: string;
}

export interface Kin {
  app: FirebaseApp; appCheck: AppCheck; ai: AI; auth: Auth; db: Firestore; rc: RemoteConfig;
  rcValues: () => RcValues; refreshRc: () => Promise<RcValues>;
}

let kin: Kin | null = null;
let rcCache: RcValues = DEFAULT_RC;

export function initKin(env: FirebaseEnv, opts: { context: 'extension' | 'web'; onRun?: (r: RunResult<unknown>) => void; allowDebugToken?: boolean }): Kin {
  if (kin) return kin;
  if (!env.VITE_FB_API_KEY || !env.VITE_FB_PROJECT_ID || !env.VITE_FB_APP_ID) throw new Error('Missing Firebase config: copy .env.example to .env');
  const app = initializeApp({
    apiKey: env.VITE_FB_API_KEY, authDomain: env.VITE_FB_AUTH_DOMAIN, projectId: env.VITE_FB_PROJECT_ID,
    storageBucket: env.VITE_FB_STORAGE_BUCKET, messagingSenderId: env.VITE_FB_MESSAGING_SENDER_ID, appId: env.VITE_FB_APP_ID,
  });

  // ---- App Check (before any AI call) ----
  const g = globalThis as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean };
  // Debug tokens only in extension builds and local dev, never in the hosted web bundle.
  const allowDebug = opts.allowDebugToken ?? opts.context === 'extension';
  if (allowDebug && env.VITE_APPCHECK_DEBUG_TOKEN) g.FIREBASE_APPCHECK_DEBUG_TOKEN = env.VITE_APPCHECK_DEBUG_TOKEN;
  const provider = opts.context === 'extension' || !env.VITE_RECAPTCHA_SITE_KEY
    ? new CustomProvider({ getToken: () => Promise.reject(new Error('No attestation provider here; debug token required')) })
    : env.VITE_RECAPTCHA_ENTERPRISE === 'true'
      ? new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY)
      : new ReCaptchaV3Provider(env.VITE_RECAPTCHA_SITE_KEY);
  const appCheck = initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true });

  // ---- AI Logic, Auth, Firestore, Remote Config ----
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const auth = getAuth(app);
  const db = getFirestore(app);
  const rc = getRemoteConfig(app);
  rc.settings.minimumFetchIntervalMillis = 60_000; // short so a live threshold change shows up in the demo
  rc.defaultConfig = { ...RC_DEFAULTS };
  const read = () => parseRc((k: RcKey) => getValue(rc, k).asString());
  const refreshRc = async () => { try { await fetchAndActivate(rc); } catch { /* offline: keep last/defaults */ } rcCache = read(); return rcCache; };
  void refreshRc();

  configureAi({ ai, rc: () => rcCache, onRun: opts.onRun });
  kin = { app, appCheck, ai, auth, db, rc, rcValues: () => rcCache, refreshRc };
  return kin;
}

export const getKin = () => { if (!kin) throw new Error('initKin() not called'); return kin; };
