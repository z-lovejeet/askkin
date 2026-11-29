// Deterministic prefilters and rules (SPEC B7.3). Code beats the model for these (A9.4):
// they gate when the on-device model runs, and they ARE the protection when device AI is unavailable.
import type { Scenario } from '../ai/schemas';

// ---------------- Pop-up signals (T2 prefilter) ----------------
export const SCARY_TEXT = /(virus|infected|hacked|security alert|call (now|immediately)|toll.?free|do not (close|shut down|restart)|trojan|spyware|computer (is |has been )?(locked|blocked))/i;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const BRAND_CLAIM = /(windows defender|microsoft|apple support|apple care|defender|antivirus|security (center|centre)|technical support|tech support|certified support|helpline)/i;

export interface PopupSignals {
  fullscreen?: boolean; beforeUnload?: boolean; manyAlerts?: boolean; audioAutoplay?: boolean; firstSeenToday?: boolean;
  text: string;
}
export function popupScore(s: PopupSignals): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  if (s.fullscreen || s.beforeUnload || s.manyAlerts) { score += 20; reasons.push('Page tries to take over the screen'); }
  if (SCARY_TEXT.test(s.text)) { score += 25; reasons.push('Scary virus or "call now" wording'); }
  if (PHONE_RE.test(s.text) && BRAND_CLAIM.test(s.text)) { score += 25; reasons.push('A phone number next to a big-company name'); }
  if (s.audioAutoplay) { score += 10; reasons.push('Plays sound by itself'); }
  if (s.firstSeenToday) { score += 10; reasons.push('A site you have never visited before'); }
  return { score, reasons };
}

// ---------------- Sensitive input + downloads (T4 prefilter) ----------------
export const SENSITIVE_NAME = /(card|cc-?num|cvv|cvc|otp|one.?time|upi|vpa|ifsc|account|acct|aadhaar|pan(no|number)?|pin\b|net.?banking)/i;
export const REMOTE_TOOL = /(anydesk|teamviewer|quick ?support|rustdesk|ultraviewer|anyassist|helper-tool|support.?tool|remote.?(desktop|access|support))/i;
export const RISKY_DOWNLOAD = /\.(exe|msi|dmg|apk|pkg|scr|bat)(\?|#|$)/i;
export const CRYPTO_GIFT = /(gift ?card|crypto|bitcoin|btc|usdt|wallet address|google play card|steam card)/i;

export type SensitiveKind = 'otp' | 'card' | 'upi' | 'bank_transfer' | 'gift_card' | 'crypto' | 'remote_access_download' | 'login' | 'other';

/** Classify a form field from its attributes and nearby label text. */
export function sensitiveField(f: { name?: string; id?: string; autocomplete?: string; placeholder?: string; label?: string; inputmode?: string; maxLength?: number }): SensitiveKind | null {
  const hay = [f.name, f.id, f.autocomplete, f.placeholder, f.label].filter(Boolean).join(' ').toLowerCase();
  if (/cc-number|cc-csc|cc-exp|card ?number|\bcvv\b|\bcvc\b|expiry/.test(hay)) return 'card';
  if (/\botp\b|one.?time|verification code/.test(hay)) return 'otp';
  if (f.inputmode === 'numeric' && f.maxLength && f.maxLength >= 4 && f.maxLength <= 8 && /code|otp/.test(hay)) return 'otp';
  if (/\bupi\b|\bvpa\b|@ok|@ybl/.test(hay)) return 'upi';
  if (/ifsc|account|acct|beneficiary/.test(hay)) return 'bank_transfer';
  if (CRYPTO_GIFT.test(hay)) return /gift/.test(hay) ? 'gift_card' : 'crypto';
  return null;
}
export function riskyLink(href: string, text = ''): boolean {
  return RISKY_DOWNLOAD.test(href) || REMOTE_TOOL.test(href) || REMOTE_TOOL.test(text);
}

// ---------------- Arrival context ----------------
export const MESSAGE_ORIGINS = ['web.whatsapp.com', 'mail.google.com', 'web.telegram.org', 'askkin.web.app/demo/inbox', 'localhost:5175/demo/inbox'];
export function arrivedFromMessage(referrerOrOpener: string | undefined): boolean {
  if (!referrerOrOpener) return false;
  return MESSAGE_ORIGINS.some((o) => referrerOrOpener.includes(o));
}
/** Trigger T4 only when sensitive input AND (arrival from a message OR a new domain): keeps false alarms near zero. */
export function shouldCheckAction(a: { sensitive: boolean; fromMessage: boolean; newDomain: boolean }): boolean {
  return a.sensitive && (a.fromMessage || a.newDomain);
}

// ---------------- Message prefilter (T3) ----------------
const MSG_TRIGGERS = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|in|co|net|org|info|top|live|xyz|win|help|tech)\b|₹|\brs\.?\s?\d|\binr\b|\$\s?\d|\busd\b|\botp\b|\bkyc\b|\bpan\b|aadhaar|account|blocked|suspended|urgent|police|\bcbi\b|customs|parcel|\bjob\b|work from home|investment|profit|lottery|won|prize|refund|electricity|disconnect)/i;
export function messageNeedsCheck(text: string, senderUnknown = false): boolean {
  return senderUnknown || MSG_TRIGGERS.test(text);
}

// ---------------- Basic protection (device AI unavailable) ----------------
const SCENARIO_RULES: [Scenario, RegExp][] = [
  ['digital_arrest', /(digital arrest|cyber ?crime bureau|\bcbi\b|police|money laundering|arrest warrant)/i],
  ['kyc_update', /(\bkyc\b|disconnect(ed|ion)?|electricity|account (will be )?(blocked|suspended))/i],
  ['remote_access', REMOTE_TOOL],
  ['tech_support_popup', SCARY_TEXT],
  ['lottery_prize', /(you (have )?won|lottery|lucky draw|prize|congratulations)/i],
  ['parcel_customs', /(parcel|customs|courier|delivery (failed|held))/i],
  ['refund_overpayment', /(refund(ed)? .*(mistake|extra)|overpa(id|yment))/i],
  ['job_fee', /(registration fee|work from home|task job|joining fee)/i],
  ['investment', /(daily profit|guaranteed returns|investment group|trading tips)/i],
];
const PRESSURE = /(urgent|immediately|within \d+ (minutes|hours)|tonight|today only|do not tell|confidential|act now|expires)/i;
const ASK = /(otp|card number|cvv|upi|gift ?card|pay|transfer|download|install|call)/i;

/** Rules-only triage used when Gemini Nano is unavailable. Conservative: needs a scenario AND pressure or an ask. */
export function basicTriage(text: string): { scam: boolean; risk: number; scenario: Scenario; red_flags: string[] } {
  const hit = SCENARIO_RULES.find(([, re]) => re.test(text));
  const pressure = PRESSURE.test(text), ask = ASK.test(text);
  const red_flags: string[] = [];
  if (hit) red_flags.push(`Looks like a known scam pattern (${hit[0].replace(/_/g, ' ')})`);
  if (pressure) red_flags.push('Pushes you to act fast or keep it secret');
  if (ask) red_flags.push('Asks you to pay, share a code, call or install something');
  const risk = Math.min(100, (hit ? 45 : 0) + (pressure ? 25 : 0) + (ask ? 20 : 0));
  return { scam: Boolean(hit) && (pressure || ask), risk, scenario: hit ? hit[0] : 'none', red_flags };
}

// ---------------- Pause card scenario line ----------------
const ACTION_LINE: Record<SensitiveKind, string> = {
  card: 'This page wants your card details.', otp: 'This page wants a one-time code (OTP).', upi: 'This page wants a UPI payment.',
  bank_transfer: 'This page wants your bank account details.', gift_card: 'This page wants gift card codes.', crypto: 'This page wants a crypto payment.',
  remote_access_download: 'This page wants you to install a remote-control app.', login: 'This page wants your password.', other: 'This page wants something sensitive.',
};
export function actionLine(a: { kinds: SensitiveKind[]; fromMessage: boolean; newDomain: boolean }): string {
  const what = ACTION_LINE[a.kinds[0] ?? 'other'];
  return `${what} ${a.fromMessage ? 'You arrived here from a message.' : a.newDomain ? 'This is a site you have not visited before.' : ''}`.trim();
}

