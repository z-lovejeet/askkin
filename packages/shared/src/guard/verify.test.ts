import { describe, expect, it } from 'vitest';
import { allowlistMatch, domainRedFlags, toEntity } from './verify';
import { DEFAULT_PLAYBOOK } from '../config/defaults';

describe('Verify: entity extraction sends only one thing', () => {
  it('reduces a full URL to its registrable domain', () => expect(toEntity('https://secure.northwind-power-kyc-update.co/verify?id=asha')).toEqual({ type: 'domain', value: 'northwind-power-kyc-update.co', claimed_brand: '' }));
  it('normalises phone numbers', () => expect(toEntity('1-800-555-0199').value).toBe('18005550199'));
  it('treats other text as a brand claim', () => expect(toEntity('SecureSoft Defender').type).toBe('brand'));
});
describe('Verify: only the allowlist says official', () => {
  it('matches a government portal', () => expect(allowlistMatch(toEntity('https://www.cybercrime.gov.in/'), DEFAULT_PLAYBOOK)).toContain('Cyber Crime'));
  it('never matches a lookalike', () => expect(allowlistMatch(toEntity('cybercrime-gov-in.help'), DEFAULT_PLAYBOOK)).toBeNull());
  it('knows the 1930 helpline', () => expect(allowlistMatch(toEntity('1930'), DEFAULT_PLAYBOOK)).not.toBeNull());
});
describe('domainRedFlags', () => {
  it('flags the demo scam domains', () => {
    expect(domainRedFlags('northwind-power-kyc-update.co').length).toBeGreaterThanOrEqual(2);
    expect(domainRedFlags('taskstar-jobs.win').length).toBeGreaterThanOrEqual(1);
  });
  it('is quiet for ordinary domains', () => expect(domainRedFlags('example.com')).toEqual([]));
});
