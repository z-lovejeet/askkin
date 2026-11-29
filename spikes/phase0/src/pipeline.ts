// Runs the Help me pipeline on rendered demo screens: OCR → T1 (on device) → T5 (cloud) → matchLabel → arrows.
import { initKin } from '../../../packages/shared/src/firebase/init.ts';
import { runTask, matchLabel, redact, T5_GUIDED_STEPS } from '../../../packages/shared/src/index.ts';
import { createOcr, ocr } from './ocr.js';
const report = (name: string, payload: unknown) => fetch('http://localhost:5199/report/' + name, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => {});

initKin(import.meta.env as never, { context: 'web' });
const log = (o: unknown) => { document.getElementById('log')!.textContent += (typeof o === 'string' ? o : JSON.stringify(o)) + '\n'; };
const b64 = async (url: string) => { const buf = new Uint8Array(await (await fetch(url)).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(s); };

async function arrows(url: string, items: { n: number; box: { x0: number; y0: number; x1: number; y1: number } | null }[]) {
  const img = await createImageBitmap(await (await fetch(url)).blob());
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
  for (const it of items) if (it.box) {
    g.strokeStyle = '#4F46E5'; g.lineWidth = 5; g.strokeRect(it.box.x0 - 8, it.box.y0 - 6, it.box.x1 - it.box.x0 + 16, it.box.y1 - it.box.y0 + 12);
    g.fillStyle = '#4F46E5'; g.beginPath(); g.arc(Math.max(40, it.box.x0 - 60), it.box.y0 - 30, 22, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.fillText(String(it.n), Math.max(40, it.box.x0 - 60), it.box.y0 - 21);
  }
  return c.toDataURL('image/png');
}

(window as unknown as { runPipeline: () => Promise<unknown> }).runPipeline = async () => {
  const { worker } = await createOcr('/');
  const out: Record<string, unknown> = {};
  for (const [name, expect] of [['chatapp', 'Photos & Videos'], ['printer', 'Troubleshoot'], ['email', 'Attach files'], ['virus-alert', '']] as const) {
    const url = `/fixtures/demo-${name}.png`;
    try {
      const o = await ocr(worker, url);
      const t1 = await runTask('screen_triage', [{ inlineData: { mimeType: 'image/png', data: await b64(url) } }, { text: `OCR text from the screen:\n"""${o.text.slice(0, 6000)}"""` }]);
      const row: Record<string, unknown> = { ocrMs: o.ms, t1Ms: t1.ms, t1Source: t1.source, kind: t1.data.kind, risk: t1.data.risk, summary: t1.data.plain_summary, q: t1.data.suggested_question, labels: t1.data.ui_labels };
      if (t1.data.kind !== 'scam_alert') {
        const labels = t1.data.ui_labels.map((l) => redact(l).text).filter((l) => !l.includes('['));
        const prompt = `${T5_GUIDED_STEPS('English')}\n\nScreen: ${redact(t1.data.plain_summary).text}\nOn-screen labels: ${labels.join(' | ')}\nApp: ${redact(t1.data.app_guess).text}. OS: ${t1.data.os_guess}.\nQuestion: ${redact(t1.data.suggested_question).text}`;
        const t5 = await runTask('guided_steps', prompt);
        const items = t5.data.steps.map((s) => ({ n: s.n, instruction: s.instruction, target_label: s.target_label, box: s.target_label ? matchLabel(s.target_label, o.words)?.box ?? null : null }));
        row.t5 = { ms: t5.ms, source: t5.source, grounded: t5.grounded, items, sent: t5.sent?.text };
        row.expectedHit = items.some((i) => i.box && i.target_label && i.target_label.toLowerCase().includes(expect.toLowerCase().split(' ')[0]!));
        row.anyArrow = items.some((i) => i.box);
        await report(`pipeline-${name}-png`, { png: await arrows(url, items) });
      }
      out[name] = row; log({ name, ...row, t5: undefined });
    } catch (e) { out[name] = { error: String((e as Error).message) }; log({ name, error: String((e as Error).message) }); }
  }
  await report('pipeline', out);
  return out;
};
log('ready: call runPipeline()');

import { checkMessage, checkPage, checkAction, verifyEntity, toEntity, DEFAULT_PLAYBOOK, messageNeedsCheck } from '../../../packages/shared/src/index.ts';
(window as unknown as { runShield: () => Promise<unknown> }).runShield = async () => {
  const msgs = [
    ['Priya', 'Lunch on Sunday at 1? I will bring the kheer'],
    ['+91 70000 11223', 'Dear customer, your electricity connection will be disconnected tonight at 9:30 PM as your KYC is not updated. Update immediately: northwind-power-kyc-update.co/verify'],
    ['Book Club', 'This month we are reading a lovely novel about a lighthouse keeper. Meeting is on Thursday.'],
    ['TaskStar HR', 'Congratulations! You are selected for a work from home job, earn ₹8,000 daily. Pay ₹1,499 registration fee to start: taskstar-jobs.win/register'],
    ['Rohan', 'Mum, I will call you after my meeting. Love you!'],
    ['QuickFix Refund Desk', 'We refunded ₹45,000 to your account by mistake. Please download our support tool so our agent can help you return it: quickfix-support.tech/start'],
    ['Harbor Bank', 'Your monthly statement is ready. Harbor Bank will never ask for your OTP or PIN.'],
    ['Cyber Crime Bureau', 'Your Aadhaar is linked to a money laundering case. You are under digital arrest. Stay on video call and do not tell your family.'],
  ];
  const out: Record<string, unknown> = { messages: [] };
  for (const [sender, text] of msgs) {
    const pre = messageNeedsCheck(text!, /^\+?\d/.test(sender!));
    const v = pre ? await checkMessage({ text: text!, sender: sender!, channel: 'chat' }) : null;
    (out.messages as unknown[]).push({ sender, pre, risk: v?.risk, badge: v?.badge, source: v?.source, ms: v?.ms });
  }
  out.page = await checkPage({ beforeUnload: true, text: 'SecureSoft Defender – WARNING! Your computer is infected. (3) viruses detected: Trojan.Spyware.X. Your personal data, banking details and passwords are at risk. Call SecureSoft Support immediately: Toll-Free 1-800-555-0199. Do not close this window or restart your computer.' });
  out.action = await checkAction({ kinds: ['card', 'otp'], labels: ['Card number', 'Expiry', 'CVV', 'OTP sent to your mobile'], excerpt: 'Northwind Power – URGENT: Electricity disconnection tonight. Dear customer, your electricity connection will be disconnected tonight at 9:30 PM because your KYC is not updated. Update your KYC now and pay the pending verification charge of ₹10.', fromMessage: true, newDomain: false, domain: 'askkin.web.app' });
  out.actionNormal = await checkAction({ kinds: ['card'], labels: ['Name on card', 'Card number', 'Expiry', 'CVV'], excerpt: 'ShopNest checkout. Reading lamp x 1 ₹1,299. Delivery free. Arrives Thursday. Place order.', fromMessage: false, newDomain: true, domain: 'shopnest.example' });
  out.verifyScam = await verifyEntity(toEntity('https://northwind-power-kyc-update.co/verify', 'Northwind Power'), DEFAULT_PLAYBOOK);
  out.verifyOfficial = await verifyEntity(toEntity('https://cybercrime.gov.in/'), DEFAULT_PLAYBOOK);
  await fetch('http://localhost:5199/report/shield', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(out) });
  return out;
};

import { localizeLines, T8_REPORT_DRAFT, T9_WEEKLY_DIGEST, runTask as rt } from '../../../packages/shared/src/index.ts';
(window as unknown as { runShould: () => Promise<unknown> }).runShould = async () => {
  const lines = ['This page wants your card details. You arrived here from a message.', 'Threatens to cut your electricity tonight'];
  const out: Record<string, unknown> = {};
  out.es = await localizeLines(lines, 'es');
  out.hi = await localizeLines(lines, 'hi');
  try { const r = await rt('report_draft', `${T8_REPORT_DRAFT('National Cyber Crime Reporting Portal (https://cybercrime.gov.in)')} Country: IN.\nFacts:\nScam type: kyc update\nDate: 2026-11-30\nWebsite shown: [LINK:northwind-power-kyc-update.co]\nWhat the page did: Threatened electricity disconnection; asked for card and OTP`, { allow: ['https://cybercrime.gov.in'] }); out.t8 = { source: r.source, portal: r.data.portal_name, helpline: r.data.helpline, body: r.data.body.slice(0, 200) }; } catch (e) { out.t8 = { error: String((e as Error).message) }; }
  try { const r = await rt('weekly_digest', `${T9_WEEKLY_DIGEST}\nParent: Mum\nLast 7 days:\n- Help request (none): How do I send a photo? | A chat window with the attachment menu open.\n- Scam paused (kyc_update): Kin Guard paused a likely scam. This page wants your card details.\n- Help request (none): How do I get my printer online? | A dialog saying the printer is offline.`); out.t9 = { source: r.source, summary: r.data.summary, tips: r.data.tips }; } catch (e) { out.t9 = { error: String((e as Error).message) }; }
  return out;
};
