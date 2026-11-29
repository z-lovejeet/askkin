import { describe, expect, it } from 'vitest';
import { arrivedFromMessage, basicTriage, messageNeedsCheck, popupScore, riskyLink, sensitiveField, shouldCheckAction } from './rules';
import { matchLabel, type OcrWord } from '../vision/match';

describe('popup prefilter', () => {
  it('fake virus page crosses the threshold (40)', () => {
    const { score } = popupScore({ fullscreen: true, text: 'SecureSoft Defender WARNING! Your computer is infected. Call Windows Defender support toll free 1-800-555-0199' });
    expect(score).toBeGreaterThanOrEqual(40);
  });
  it('the SecureSoft demo page scores ≥ 60 (instant Pause) once its beforeunload trap is seen', () => {
    const text = 'SecureSoft Defender – WARNING! Your computer is infected. (3) viruses detected. Call SecureSoft Support immediately: Toll-Free 1-800-555-0199. Do not close this window or restart your computer.';
    expect(popupScore({ beforeUnload: true, text }).score).toBeGreaterThanOrEqual(60);
    expect(popupScore({ text }).score).toBeLessThan(60); // without a takeover signal it waits for Nano
  });
  it('a normal news page stays low', () => {
    expect(popupScore({ text: 'City library opens new reading room for seniors' }).score).toBeLessThan(40);
  });
});

describe('moment-of-action rules', () => {
  it('detects card, OTP, UPI and bank fields', () => {
    expect(sensitiveField({ autocomplete: 'cc-number' })).toBe('card');
    expect(sensitiveField({ label: 'OTP sent to your mobile' })).toBe('otp');
    expect(sensitiveField({ name: 'vpa', label: 'Your UPI ID' })).toBe('upi');
    expect(sensitiveField({ name: 'ifsc' })).toBe('bank_transfer');
    expect(sensitiveField({ name: 'email', label: 'Email' })).toBeNull();
  });
  it('flags remote-access tools and installers', () => {
    expect(riskyLink('https://quickfix-support.tech/helper-tool.exe')).toBe(true);
    expect(riskyLink('https://x.example/download', 'Download AnyDesk')).toBe(true);
    expect(riskyLink('https://shop.example/cart')).toBe(false);
  });
  it('only checks when sensitive AND (from a message OR new domain)', () => {
    expect(shouldCheckAction({ sensitive: true, fromMessage: true, newDomain: false })).toBe(true);
    expect(shouldCheckAction({ sensitive: true, fromMessage: false, newDomain: false })).toBe(false); // normal shopping
    expect(shouldCheckAction({ sensitive: false, fromMessage: true, newDomain: true })).toBe(false);
  });
  it('recognises arrival from chat and mail apps and the demo inbox', () => {
    expect(arrivedFromMessage('https://askkin.web.app/demo/inbox')).toBe(true);
    expect(arrivedFromMessage('https://news.example.com')).toBe(false);
  });
});

describe('message prefilter', () => {
  it('passes risky messages, skips small talk', () => {
    expect(messageNeedsCheck('Your electricity will be disconnected tonight, update KYC')).toBe(true);
    expect(messageNeedsCheck('See you at lunch on Sunday!')).toBe(false);
  });
});

describe('basicTriage (no device AI)', () => {
  it('flags a fake virus alert', () => {
    const r = basicTriage('Your computer is infected with a trojan. Call support now 1-800-555-0199. Do not close this window.');
    expect(r.scam).toBe(true);
    expect(r.scenario).toBe('tech_support_popup');
  });
  it('flags digital arrest', () => expect(basicTriage('Cyber Crime Bureau: you are under digital arrest. Pay deposit via UPI within 2 hours. Do not tell family.').scenario).toBe('digital_arrest'));
  it('leaves a printer dialog alone', () => expect(basicTriage('Printer offline. Check that the printer is turned on. Troubleshoot Cancel').scam).toBe(false));
});

describe('matchLabel: target_label → OCR box', () => {
  const w = (text: string, x0: number, y0: number, x1 = x0 + text.length * 9, y1 = y0 + 16): OcrWord => ({ text, bbox: { x0, y0, x1, y1 } });
  const words = [
    w('Document', 400, 525), w('Photos', 400, 567), w('&', 460, 567), w('Videos', 475, 567),
    w('Camera', 400, 609), w('Contact', 400, 651), w('Poll', 400, 693), w('Type', 418, 760), w('a', 460, 760), w('message', 472, 760),
  ];
  it('matches a multi-word label to the union box', () => {
    const m = matchLabel('Photos & Videos', words)!;
    expect(m.text).toBe('Photos & Videos');
    expect(m.box.x0).toBe(400); expect(m.box.y0).toBe(567);
  });
  it('tolerates OCR noise', () => {
    const noisy = [w('Ph0tos', 400, 567), w('&', 460, 567), w('Vidcos', 475, 567)];
    expect(matchLabel('Photos & Videos', noisy)?.text).toBe('Ph0tos & Vidcos');
  });
  it('picks the right line among similar words', () => expect(matchLabel('Camera', words)?.box.y0).toBe(609));
  it('returns null when the label is not on screen', () => expect(matchLabel('Settings', words)).toBeNull());
});
