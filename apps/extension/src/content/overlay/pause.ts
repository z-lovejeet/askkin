// The Pause card (SPEC B5.3): full-viewport dim overlay, centred white card with a red top bar,
// three questions, a 10-second countdown ring before "Continue anyway", and Call / Leave / Verify.
// Built in a closed shadow root so pages (including scam pages that hijack the keyboard) can't
// restyle or remove it. Keyboard accessible, focus-trapped, aria-live, reduced-motion aware.
import { uiFor, type VerifyOutcome } from '@askkin/shared/content';

export interface PauseOptions {
  line: string; flags: string[]; source: 'on_device' | 'in_cloud' | 'rules'; risk?: number; pending?: boolean;
  trustedPhone?: string; trustedName?: string; lang?: string;
  onVerify: () => Promise<VerifyOutcome | { error: string }>;
  onLeave: () => void;
}
export interface PauseHandle { update(v: { line?: string; flags?: string[]; source?: PauseOptions['source']; risk?: number; pending?: boolean; translatedBy?: PauseOptions['source'] }): void; close(): void; result: Promise<'continue' | 'leave'> }

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Noto Sans Devanagari", sans-serif; }
.dim { position: fixed; inset: 0; z-index: 2147483647; background: rgba(15,23,42,.62); display: grid; place-items: center; padding: 16px; animation: fade .18s ease-out; }
@keyframes fade { from { opacity: 0 } to { opacity: 1 } }
.card { width: min(560px, 100%); max-height: calc(100vh - 32px); overflow: auto; background: #fff; border-radius: 24px; box-shadow: 0 30px 80px -20px rgba(8,59,55,.5); color: #0F172A; font-size: 18px; line-height: 1.45; }
.bar { height: 8px; background: #B91C1C; border-radius: 24px 24px 0 0; }
.body { padding: 24px 26px 22px; }
.head { display: flex; gap: 16px; align-items: flex-start; justify-content: space-between; }
h2 { margin: 0; font-size: 28px; line-height: 1.15; letter-spacing: -.02em; }
.line { margin: 8px 0 0; color: #475569; font-size: 18px; }
.ring { flex: none; width: 56px; height: 56px; position: relative; }
.ring svg { transform: rotate(-90deg); width: 56px; height: 56px; }
.ring span { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-size: 18px; color: #B91C1C; }
.ring circle.fg { transition: stroke-dashoffset 1s linear; }
ul.flags { list-style: none; padding: 0; margin: 14px 0 0; display: grid; gap: 6px; }
ul.flags li { background: #FEF2F2; border-radius: 14px; padding: 8px 12px; font-size: 16px; }
.qs { margin: 16px 0 0; display: grid; gap: 8px; }
.qs label { display: flex; gap: 12px; align-items: center; border: 1px solid #E2E8F0; border-radius: 14px; padding: 12px 14px; cursor: pointer; font-size: 17px; }
.qs input { width: 22px; height: 22px; accent-color: #0F766E; flex: none; }
.btns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 18px; }
button, a.btn { min-height: 52px; border-radius: 16px; border: 0; font: inherit; font-weight: 650; font-size: 17px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; text-decoration: none; padding: 0 16px; }
.call { background: #0F766E; color: #fff; } .leave { background: #0F172A; color: #fff; }
.verify { grid-column: span 2; background: #fff; color: #0F172A; border: 1px solid #E2E8F0; }
.cont { grid-column: span 2; background: transparent; color: #475569; font-weight: 500; min-height: 44px; }
.cont:disabled { opacity: .45; cursor: not-allowed; }
.call[aria-disabled="true"] { background: #CCEAE6; color: #083B37; cursor: default; }
button:focus-visible, a.btn:focus-visible, input:focus-visible { outline: 3px solid #4F46E5; outline-offset: 2px; }
.foot { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; gap: 10px; flex-wrap: wrap; }
.badge { display: inline-flex; gap: 6px; align-items: center; color: #fff; border-radius: 999px; padding: 4px 12px; font-size: 14px; font-weight: 650; }
.b-on_device { background: #0F766E; } .b-in_cloud { background: #4F46E5; } .b-rules { background: #475569; }
.small { font-size: 14px; color: #475569; } .tbadge[hidden] { display: none; }
.vres { margin-top: 12px; border-radius: 16px; padding: 14px; font-size: 16px; }
.v-suspicious { background: #FEF2F2; } .v-official { background: #F0FDF4; } .v-unknown { background: #FFFBEB; }
.vres a { color: #0F766E; }
details { margin-top: 8px; font-size: 14px; } pre { white-space: pre-wrap; background: #EEF0FF; border-radius: 12px; padding: 10px; font-size: 13px; max-height: 180px; overflow: auto; }
.checking { display: inline-flex; gap: 8px; align-items: center; color: #475569; font-size: 15px; margin-top: 10px; }
.checking[hidden] { display: none; }
@media (prefers-reduced-motion: reduce) { .dim { animation: none; } .ring circle.fg { transition: none; } }
`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const BADGE: Record<PauseOptions['source'], string> = { on_device: '🛡 On this device', in_cloud: '☁ Cloud · redacted', rules: '🛡 Basic protection' };
let open: PauseHandle | null = null;

export function showPause(o: PauseOptions): PauseHandle {
  if (open) { open.update(o); return open; }
  const t = uiFor(o.lang ?? 'en');
  const host = document.createElement('askkin-pause');
  const root = host.attachShadow({ mode: 'closed' });
  const callHtml = o.trustedPhone
    ? `<a class="btn call" href="tel:${esc(o.trustedPhone)}">📞 ${esc(t.call(o.trustedName || 'family'))}</a>`
    : `<a class="btn call" aria-disabled="true" title="Add a trusted phone number in Kin Guard settings">📞 ${esc(t.callFamily)}</a>`;
  root.innerHTML = `<style>${CSS}</style>
  <div class="dim"><div class="card" role="alertdialog" aria-modal="true" aria-labelledby="t" aria-describedby="l">
    <div class="bar"></div><div class="body">
      <div class="head"><div><h2 id="t">${esc(t.pauseTitle)}</h2><p class="line" id="l" aria-live="polite"></p></div>
        <div class="ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="#FDE2E2" stroke-width="4"/><circle class="fg" cx="20" cy="20" r="17" fill="none" stroke="#B91C1C" stroke-width="4" stroke-linecap="round" stroke-dasharray="107" stroke-dashoffset="0"/></svg><span>10</span></div></div>
      <div class="checking" hidden>${esc(t.checking)}</div>
      <ul class="flags"></ul>
      <div class="qs" role="group" aria-label="Ask yourself">
        <label><input type="checkbox"> ${esc(t.q1)}</label>
        <label><input type="checkbox"> ${esc(t.q2)}</label>
        <label><input type="checkbox"> ${esc(t.q3)}</label>
      </div>
      <div class="btns">${callHtml}<button class="leave">${esc(t.leave)}</button><button class="verify">${esc(t.verify)}</button><button class="cont" disabled>${esc(t.continueWait)}</button></div>
      <div class="vwrap" aria-live="polite"></div>
      <div class="foot"><span class="badge"></span><span class="tbadge" hidden></span><span class="small">${esc(t.footer)}</span></div>
    </div></div></div>`;
  document.documentElement.appendChild(host);
  const $ = <T extends Element>(s: string) => root.querySelector(s) as T;

  const render = (v: Partial<PauseOptions>) => {
    if (v.line !== undefined) $('.line').textContent = v.line;
    if (v.flags) $('.flags').innerHTML = v.flags.slice(0, 3).map((f) => `<li>⚠ ${esc(f)}</li>`).join('');
    if (v.source) { const b = $<HTMLElement>('.badge'); b.className = `badge b-${v.source}`; b.textContent = BADGE[v.source]; }
    if (v.pending !== undefined) $<HTMLElement>('.checking').hidden = !v.pending;
    const tv = v as { translatedBy?: PauseOptions['source'] };
    if (tv.translatedBy) { const b = $<HTMLElement>('.tbadge'); b.hidden = false; b.className = `badge b-${tv.translatedBy}`; b.textContent = `${t.translated}: ${BADGE[tv.translatedBy]}`; }
  };
  render(o);

  let resolve!: (r: 'continue' | 'leave') => void;
  const result = new Promise<'continue' | 'leave'>((r) => (resolve = r));
  const close = () => { clearInterval(timer); host.remove(); document.removeEventListener('keydown', keyTrap, true); open = null; };

  // countdown ring
  let left = 10;
  const fg = $<SVGCircleElement>('circle.fg'), num = $<HTMLElement>('.ring span'), cont = $<HTMLButtonElement>('.cont');
  const timer = setInterval(() => {
    left -= 1; num.textContent = String(Math.max(0, left)); fg.setAttribute('stroke-dashoffset', String(107 * (1 - left / 10)));
    if (left <= 0) { clearInterval(timer); cont.disabled = false; cont.textContent = t.continueNow; }
  }, 1000);

  $('.leave').addEventListener('click', () => { close(); resolve('leave'); o.onLeave(); });
  cont.addEventListener('click', () => { if (!cont.disabled) { close(); resolve('continue'); } });
  $('.verify').addEventListener('click', async () => {
    const w = $<HTMLElement>('.vwrap');
    w.innerHTML = `<div class="vres v-unknown">Checking just this site's address…</div>`;
    const r = await o.onVerify();
    if ('error' in r) { w.innerHTML = `<div class="vres v-unknown">Couldn't check right now. If you weren't expecting this page, leave it.</div>`; return; }
    const title = { official: '✅ Official', suspicious: '⚠ Looks suspicious', unknown: '❔ Not confirmed' }[r.verdict];
    w.innerHTML = `<div class="vres v-${r.verdict}"><b>${title}:</b> ${esc(r.entity.value)}<br>${esc(r.explanation)}
      ${r.flags.length ? `<ul>${r.flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
      ${r.sources.length ? `<div>${r.sources.slice(0, 2).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noreferrer">${esc(s.title)}</a>`).join(' · ')}</div>` : ''}
      <div class="foot"><span class="badge b-${r.source}">${BADGE[r.source]}</span></div>
      <details><summary>What was sent</summary>${r.sent ? `<pre>${esc(r.sent.text)}</pre>` : '<p>Nothing left this computer.</p>'}</details></div>`;
  });

  // focus trap; Escape only works after the countdown
  const focusables = () => Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled]), a.btn[href], input'));
  const keyTrap = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !cont.disabled) { e.preventDefault(); cont.click(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(); if (!f.length) return;
    const active = root.activeElement as HTMLElement | null;
    const i = active ? f.indexOf(active) : -1;
    e.preventDefault();
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]!.focus();
  };
  document.addEventListener('keydown', keyTrap, true);
  (document.activeElement as HTMLElement | null)?.blur?.();
  setTimeout(() => $<HTMLElement>('.leave').focus(), 50);

  open = { update: render, close, result };
  return open;
}
