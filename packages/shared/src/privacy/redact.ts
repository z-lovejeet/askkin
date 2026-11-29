// Redaction pipeline (SPEC B8). Runs on the device before anything goes to the cloud or to family.
// 1. Deterministic regex pass → typed placeholders ([EMAIL], [PHONE], [CARD], [LINK:example.com], …).
// 2. assertRedacted(): re-runs the detectors on the exact outgoing payload and THROWS if anything is left.
//    Every cloud call goes through it (see ai/run.ts). This is the code behind the promise
//    "only a short, redacted text summary ever leaves the device".

export type PiiType =
  | 'EMAIL' | 'UPI' | 'LINK' | 'CARD' | 'AADHAAR' | 'PHONE' | 'ACCOUNT' | 'IFSC' | 'PAN' | 'OTP' | 'AMOUNT' | 'ADDRESS';

export interface RedactionResult { text: string; found: PiiType[] }

const MULTI_PART_SUFFIXES = new Set(['co.in', 'gov.in', 'org.in', 'net.in', 'ac.in', 'co.uk', 'org.uk', 'gov.uk', 'com.au', 'co.jp']);

/** eTLD+1 of a hostname (small built-in suffix list; good enough for display + verification). */
export function registrableDomain(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  const parts = h.split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const last2 = parts.slice(-2).join('.');
  return MULTI_PART_SUFFIXES.has(last2) ? parts.slice(-3).join('.') : last2;
}

export function luhnValid(digits: string): boolean {
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return digits.length > 0 && sum % 10 === 0;
}

const TLDS = 'com|in|co|net|org|info|top|live|xyz|win|help|tech|io|app|me|biz|site|online|shop|uk|gov|edu|example|club|link|click|support';
// Order matters: earlier detectors consume text so later ones don't double-match.
const DETECTORS: { type: PiiType; re: RegExp; replace?: (m: string) => string | null }[] = [
  { type: 'EMAIL', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g },
  { type: 'UPI', re: /\b[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}\b/g },
  {
    type: 'LINK',
    re: new RegExp(String.raw`\b(?:https?:\/\/)?(?:www\.)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:${TLDS}))\b(?::\d+)?(?:[\/?#][^\s"'<>)\]]*)?`, 'gi'),
    replace: (m) => {
      const host = m.replace(/^https?:\/\//i, '').split(/[\/?#:]/)[0] ?? '';
      return `[LINK:${registrableDomain(host)}]`;
    },
  },
  { type: 'CARD', re: /\b(?:\d[ -]?){12,18}\d\b/g, replace: (m) => (luhnValid(m.replace(/\D/g, '')) ? '[CARD]' : null) },
  { type: 'AADHAAR', re: /\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g },
  {
    type: 'PHONE',
    re: /(?<![\d+])(?:\+\d{1,3}[\s-]?)?(?:\(\d{3}\)\s?\d{3}[\s-]?\d{4}|\d{1,4}[\s-]\d{3}[\s-]\d{3}[\s-]\d{4}|\d{3}[\s-]\d{3}[\s-]\d{4}|[6-9]\d{4}[\s-]?\d{5}|\+\d{8,14})(?!\d)/g,
  },
  { type: 'IFSC', re: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g },
  { type: 'PAN', re: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g },
  { type: 'ACCOUNT', re: /\b\d{9,18}\b/g },
  { type: 'OTP', re: /\b(?:otp|one[- ]time (?:password|code)|verification code|passcode|pin|code)\b[^\d\n]{0,20}\d{4,8}\b|\b\d{4,8}\b(?=[^\d\n]{0,20}\b(?:is your|otp|one[- ]time|verification code)\b)/gi },
  { type: 'AMOUNT', re: /(?:₹|rs\.?|inr|\$|usd|us\$)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:lakh|lac|crore|k|m))?|\b\d[\d,]*(?:\.\d+)?\s?(?:rupees|inr|usd|dollars|lakh|crore)\b/gi },
  {
    type: 'ADDRESS',
    re: /\b(?:flat|house|h\.?\s?no\.?|plot|door)\s*(?:no\.?\s*)?[\w-]*\d[\w-]*[^\n,]{0,40}|\b\d{1,5}[,\s]+(?:[A-Za-z]+\s){1,4}(?:road|rd|street|st|lane|ln|marg|nagar|colony|sector|avenue|ave|society)\b/gi,
  },
];

const PLACEHOLDER_RE = /\[(?:EMAIL|UPI|LINK(?::[^\]\s]*)?|CARD|AADHAAR|PHONE|ACCOUNT|IFSC|PAN|OTP|AMOUNT|ADDRESS|NAME)\]/g;

function applyDetectors(input: string, onMatch: (type: PiiType, m: string) => string): string {
  let text = input;
  for (const d of DETECTORS) {
    text = text.replace(d.re, (m) => {
      if (/^\[[A-Z]+(?::[^\]]*)?\]$/.test(m)) return m; // already a placeholder
      return onMatch(d.type, m);
    });
  }
  return text;
}

/** Replace personal data with typed placeholders. Pure, deterministic, runs on device. */
export function redact(input: string): RedactionResult {
  const found = new Set<PiiType>();
  // Protect existing placeholders from being re-matched (e.g. the domain inside [LINK:x.com]).
  const saved: string[] = [];
  const shielded = input.replace(PLACEHOLDER_RE, (m) => `\u0000${saved.push(m) - 1}\u0000`);
  const out = applyDetectors(shielded, (type, m) => {
    const det = DETECTORS.find((d) => d.type === type)!;
    const rep = det.replace ? det.replace(m) : `[${type}]`;
    if (rep === null) return m;
    found.add(type);
    return rep;
  });
  return { text: out.replace(/\u0000(\d+)\u0000/g, (_, i) => saved[Number(i)] ?? ''), found: [...found] };
}

/** Redact every string value in a JSON-like object (keys untouched). */
export function redactDeep<T>(value: T): T {
  if (typeof value === 'string') return redact(value).text as unknown as T;
  if (Array.isArray(value)) return value.map(redactDeep) as unknown as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, redactDeep(v)])) as T;
  }
  return value;
}

export class RedactionError extends Error {
  constructor(public readonly types: PiiType[]) {
    super(`Blocked: outgoing payload still contains personal data (${types.join(', ')})`);
    this.name = 'RedactionError';
  }
}

/** Find unredacted personal data in an outgoing payload. `allow` lists exact values that may pass
 * (e.g. the single domain or phone number the user asked Verify to check). */
export function findPii(payload: unknown, allow: string[] = []): PiiType[] {
  let text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  text = text.replace(PLACEHOLDER_RE, ' ');
  for (const a of allow) if (a) text = text.split(a).join(' ');
  const found = new Set<PiiType>();
  applyDetectors(text, (type, m) => {
    const det = DETECTORS.find((d) => d.type === type)!;
    if (det.replace && det.replace(m) === null) return m;
    found.add(type);
    return ' ';
  });
  return [...found];
}

/** The guard. Called on the exact payload before every cloud call. Throws instead of leaking. */
export function assertRedacted(payload: unknown, opts: { allow?: string[] } = {}): void {
  const left = findPii(payload, opts.allow);
  if (left.length) throw new RedactionError(left);
}
