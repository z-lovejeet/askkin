// Remote Config keys with in-code defaults (SPEC B9). The same values are published by
// remoteconfig.template.json, so a live change (e.g. pause_threshold) needs no new build.

export interface OfficialSource { title: string; url: string }
export interface Playbook {
  scenarios: Record<string, { label: string; examples: string[] }>;
  report_portals: Record<'IN' | 'US' | 'UK', { name: string; url: string; helpline?: string }>;
  /** Curated official help pages by topic, used when Google Search grounding isn't available (D6). */
  help_sources: Record<string, OfficialSource[]>;
  /** Domains/numbers we know are official. Verify returns `official` ONLY on an exact match (D6). */
  official_allowlist: { domains: Record<string, string>; phones: Record<string, string> };
}

export const DEFAULT_PLAYBOOK: Playbook = {
  scenarios: {
    tech_support_popup: { label: 'Fake virus warning', examples: ['Your computer is infected', 'Call support now'] },
    digital_arrest: { label: 'Fake police / "digital arrest"', examples: ['Stay on video call', 'Do not tell family'] },
    kyc_update: { label: 'Fake KYC / disconnection', examples: ['Electricity will be cut tonight', 'Update KYC'] },
    job_fee: { label: 'Job that asks for a fee', examples: ['Registration fee', 'Work from home'] },
    parcel_customs: { label: 'Parcel / customs fee', examples: ['Parcel held at customs'] },
    refund_overpayment: { label: 'Refund / overpayment trick', examples: ['We refunded too much'] },
    investment: { label: 'Investment group', examples: ['30% daily profit'] },
    lottery_prize: { label: 'Lottery / prize', examples: ['You have won'] },
    family_emergency: { label: 'Family emergency request', examples: ['I am in trouble, send money'] },
    remote_access: { label: 'Remote-access app request', examples: ['Download support tool', 'Share the access code'] },
  },
  report_portals: {
    IN: { name: 'National Cyber Crime Reporting Portal', url: 'https://cybercrime.gov.in', helpline: '1930' },
    US: { name: 'FTC ReportFraud', url: 'https://reportfraud.ftc.gov' },
    UK: { name: 'Action Fraud', url: 'https://www.actionfraud.police.uk' },
  },
  help_sources: {
    scam: [
      { title: 'National Cyber Crime Reporting Portal (India)', url: 'https://cybercrime.gov.in' },
      { title: 'FTC: How to spot, avoid and report tech support scams', url: 'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams' },
    ],
    chrome: [{ title: 'Google Chrome Help', url: 'https://support.google.com/chrome' }],
    gmail: [{ title: 'Gmail Help: attach files', url: 'https://support.google.com/mail/answer/6584' }],
    printer: [{ title: 'Google Chrome Help: print from Chrome', url: 'https://support.google.com/chrome/answer/1069693' }],
    general: [{ title: 'Google Chrome Help', url: 'https://support.google.com/chrome' }],
  },
  official_allowlist: {
    domains: {
      'cybercrime.gov.in': 'National Cyber Crime Reporting Portal (Govt. of India)',
      'ftc.gov': 'US Federal Trade Commission',
      'actionfraud.police.uk': 'Action Fraud (UK police)',
      'google.com': 'Google',
    },
    phones: { '1930': 'India national cyber-fraud helpline' },
  },
};

export const RC_DEFAULTS = {
  cloud_model: 'gemini-3.5-flash-lite',
  prompt_version: 'v1',
  pause_threshold: 70,
  badge_threshold: 55,
  popup_prefilter: 40,
  scam_playbook_json: JSON.stringify(DEFAULT_PLAYBOOK),
  supported_ondevice_languages: JSON.stringify(['en', 'es', 'ja', 'de', 'fr']),
  features_json: JSON.stringify({ digest: false, telegram: false, ios: false, grounding: true }),
} as const;
export type RcKey = keyof typeof RC_DEFAULTS;

/** Small typed view over Remote Config values (or defaults when RC is unavailable/offline). */
export interface RcValues {
  cloud_model: string; prompt_version: string;
  pause_threshold: number; badge_threshold: number; popup_prefilter: number;
  playbook: Playbook; supported_ondevice_languages: string[];
  features: { digest: boolean; telegram: boolean; ios: boolean; grounding: boolean };
}

export function parseRc(get: (k: RcKey) => string | number | undefined): RcValues {
  const s = (k: RcKey) => String(get(k) ?? RC_DEFAULTS[k]);
  const n = (k: RcKey) => { const v = Number(get(k)); return Number.isFinite(v) && v > 0 ? v : Number(RC_DEFAULTS[k]); };
  const j = <T>(k: RcKey): T => { try { return JSON.parse(s(k)) as T; } catch { return JSON.parse(String(RC_DEFAULTS[k])) as T; } };
  return {
    cloud_model: s('cloud_model'), prompt_version: s('prompt_version'),
    pause_threshold: n('pause_threshold'), badge_threshold: n('badge_threshold'), popup_prefilter: n('popup_prefilter'),
    playbook: j<Playbook>('scam_playbook_json'),
    supported_ondevice_languages: j<string[]>('supported_ondevice_languages'),
    features: j<RcValues['features']>('features_json'),
  };
}

export const DEFAULT_RC: RcValues = parseRc(() => undefined);
