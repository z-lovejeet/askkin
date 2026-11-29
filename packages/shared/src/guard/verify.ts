// Verify (T6) — deterministic half. An entity is only ever called "official" by an exact allowlist
// match from Remote Config (D6); the cloud model explains, it never upgrades a verdict.
import { registrableDomain } from '../privacy/redact';
import type { Playbook } from '../config/defaults';

export type EntityType = 'domain' | 'phone' | 'brand';
export interface Entity { type: EntityType; value: string; claimed_brand: string }

/** Normalise what the user wants checked into ONE entity (this is all that may leave the device). */
export function toEntity(raw: string, claimedBrand = ''): Entity {
  const s = raw.trim();
  if (/^[+\d][\d\s().-]{2,}$/.test(s)) return { type: 'phone', value: s.replace(/[^\d+]/g, ''), claimed_brand: claimedBrand };
  try {
    const host = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).hostname;
    if (host.includes('.')) return { type: 'domain', value: registrableDomain(host), claimed_brand: claimedBrand };
  } catch { /* not a URL */ }
  return { type: 'brand', value: s.slice(0, 60), claimed_brand: claimedBrand };
}

export function allowlistMatch(e: Entity, pb: Playbook): string | null {
  if (e.type === 'domain') return pb.official_allowlist.domains[e.value] ?? null;
  if (e.type === 'phone') return pb.official_allowlist.phones[e.value] ?? null;
  return null;
}

const RISKY_TLDS = /\.(top|win|xyz|live|help|tech|info|click|link|support|online|site|shop|club)$/i;
const BAIT_WORDS = /(kyc|update|verify|secure|support|refund|helpdesk|customs|clearance|claim|winner|alert|login|account)/i;

/** Plain-language red flags from the domain string alone (works offline). */
export function domainRedFlags(domain: string): string[] {
  const f: string[] = [];
  const name = domain.split('.')[0] ?? '';
  if (RISKY_TLDS.test(domain)) f.push(`Uses an unusual ending (.${domain.split('.').pop()}) that big companies rarely use`);
  if (BAIT_WORDS.test(name)) f.push('The address contains words like "kyc", "update" or "support", a common trick');
  if ((name.match(/-/g) ?? []).length >= 2) f.push('A long address with many dashes, often used to look official');
  return f;
}
