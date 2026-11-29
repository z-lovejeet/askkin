import { describe, expect, it } from 'vitest';
import { assertRedacted, findPii, luhnValid, redact, redactDeep, RedactionError, registrableDomain } from './redact';

const r = (s: string) => redact(s).text;

describe('redact: personal data becomes typed placeholders', () => {
  const cases: [string, string, string][] = [
    ['email', 'Write to asha.k@example.com today', 'Write to [EMAIL] today'],
    ['email with subdomain', 'from rohan@mail.northwind.co.in', 'from [EMAIL]'],
    ['UPI id', 'Pay to asha@okhdfc now', 'Pay to [UPI] now'],
    ['UPI with digits', 'send to 9876543210@ybl', 'send to [UPI]'],
    ['URL keeps only eTLD+1', 'Open https://secure.northwind-power-kyc.co/verify?id=88&u=asha', 'Open [LINK:northwind-power-kyc.co]'],
    ['bare domain', 'go to quickfix-support.tech/start', 'go to [LINK:quickfix-support.tech]'],
    ['co.in suffix', 'visit www.portal.gov.in/report', 'visit [LINK:portal.gov.in]'],
    ['Luhn-valid card with spaces', 'card 4111 1111 1111 1111 exp', 'card [CARD] exp'],
    ['Luhn-valid card with dashes', '5500-0000-0000-0004', '[CARD]'],
    ['Aadhaar 4-4-4', 'Aadhaar 2345 6789 0123 linked', 'Aadhaar [AADHAAR] linked'],
    ['Aadhaar plain 12 digits', 'id 234567890123', 'id [AADHAAR]'],
    ['Indian mobile with +91', 'call +91 98765 43210', 'call [PHONE]'],
    ['Indian mobile 10 digits', 'call 9876543210 now', 'call [PHONE] now'],
    ['US toll-free', 'Toll-Free 1-800-555-0199', 'Toll-Free [PHONE]'],
    ['US with parens', 'helpline +1 (888) 555-0147', 'helpline [PHONE]'],
    ['IFSC', 'IFSC HDFC0001234', 'IFSC [IFSC]'],
    ['PAN', 'PAN ABCDE1234F', 'PAN [PAN]'],
    ['bank account', 'a/c 123456789012345', 'a/c [ACCOUNT]'],
    ['OTP after keyword', 'Your OTP is 482913', 'Your [OTP]'],
    ['OTP before keyword', '482913 is your verification code', '[OTP] is your verification code'],
    ['rupee amount', 'fee of ₹1,499 via UPI', 'fee of [AMOUNT] via UPI'],
    ['Rs amount', 'refund Rs. 45,000 today', 'refund [AMOUNT] today'],
    ['lakh amount', 'won 25 lakh', 'won [AMOUNT]'],
    ['dollar amount', 'pay $299.99', 'pay [AMOUNT]'],
    ['address', 'Flat 12B, Shanti Apartments, Pune', '[ADDRESS], Shanti Apartments, Pune'],
    ['street address', 'lives at 221 Baker Street', 'lives at [ADDRESS]'],
  ];
  for (const [name, input, expected] of cases) {
    it(name, () => expect(r(input)).toBe(expected));
  }
});

describe('redact: leaves ordinary text alone', () => {
  const untouched = [
    'WhatsApp chat window with the attachment menu open.',
    'Printer "Inkwell 2200" is offline. Check Wi-Fi.',
    'Windows 11 update needs a restart in 2026.',
    'Click Photos & Videos, then choose a photo.',
    'Error code 0x80070424 appeared.',
    'Step 3 of 7',
    'A fake security alert claiming 3 viruses.',
    'U.S. and India both have this scam.',
  ];
  for (const s of untouched) it(`keeps: ${s}`, () => expect(r(s)).toBe(s));

  it('a 16-digit number failing Luhn is not called a card (it becomes an account number)', () => {
    expect(r('ref 1234567890123456')).toBe('ref [ACCOUNT]');
  });
  it('reports which types were found', () => {
    expect(redact('mail a@b.com or call 9876543210').found.sort()).toEqual(['EMAIL', 'PHONE']);
  });
  it('is idempotent', () => {
    const once = r('OTP 1234, card 4111 1111 1111 1111, https://x.example.com/a');
    expect(r(once)).toBe(once);
  });
});

describe('redactDeep', () => {
  it('redacts nested string values and keeps keys', () => {
    expect(redactDeep({ summary: 'call 9876543210', steps: ['mail a@b.com'], n: 3 }))
      .toEqual({ summary: 'call [PHONE]', steps: ['mail [EMAIL]'], n: 3 });
  });
});

describe('assertRedacted: the guard before every cloud call', () => {
  it('throws on a raw phone number', () => {
    expect(() => assertRedacted({ question: 'they said call +1 (888) 555-0147' })).toThrow(RedactionError);
  });
  it('throws on a raw card number nested deep', () => {
    expect(() => assertRedacted({ a: { b: ['4111111111111111'] } })).toThrow(/CARD/);
  });
  it('throws on an email, OTP, Aadhaar and full URL', () => {
    expect(findPii('x@y.com OTP 4821 2345 6789 0123 https://evil.example.com/p').sort())
      .toEqual(['AADHAAR', 'EMAIL', 'LINK', 'OTP'].sort());
  });
  it('passes once redacted (placeholders, including [LINK:domain], are fine)', () => {
    const payload = redactDeep({ summary: 'Pay ₹1,499 at https://taskstar-jobs.win/pay or call 9876543210' });
    expect(() => assertRedacted(payload)).not.toThrow();
    expect(payload.summary).toBe('Pay [AMOUNT] at [LINK:taskstar-jobs.win] or call [PHONE]');
  });
  it('passes plain descriptive text', () => {
    expect(() => assertRedacted({ summary: 'A chat window with the attachment menu open.', os: 'macos' })).not.toThrow();
  });
  it('allows exactly the entity the user asked to verify, nothing more', () => {
    expect(() => assertRedacted({ type: 'domain', value: 'northwind-power-kyc.co' }, { allow: ['northwind-power-kyc.co'] })).not.toThrow();
    expect(() => assertRedacted({ value: 'northwind-power-kyc.co', extra: 'call 9876543210' }, { allow: ['northwind-power-kyc.co'] })).toThrow(/PHONE/);
  });
  it('error lists the types but never echoes the data', () => {
    try { assertRedacted('call 9876543210'); } catch (e) {
      expect((e as Error).message).toContain('PHONE');
      expect((e as Error).message).not.toContain('9876543210');
    }
  });
});

describe('helpers', () => {
  it('luhn', () => { expect(luhnValid('4111111111111111')).toBe(true); expect(luhnValid('4111111111111112')).toBe(false); });
  it('registrableDomain', () => {
    expect(registrableDomain('a.b.northwind.co.in')).toBe('northwind.co.in');
    expect(registrableDomain('www.Example.com')).toBe('example.com');
  });
});
