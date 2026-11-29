// Message badge (SPEC B5.3): a small pill next to a risky message; click opens a details popover
// with red flags, Verify (the message's link only) and Ask family.
import type { VerifyOutcome } from '@askkin/shared/content';

const CSS = `
:host { all: initial; display: inline-block; vertical-align: middle; margin-left: 8px; position: relative; }
* { box-sizing: border-box; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
.pill { display: inline-flex; align-items: center; gap: 6px; border: 0; cursor: pointer; background: #FEF2F2; color: #B91C1C; border-radius: 999px; padding: 4px 12px; font-size: 13px; font-weight: 650; box-shadow: inset 0 0 0 1px rgba(185,28,28,.25); }
.pill:focus-visible, button:focus-visible { outline: 3px solid #4F46E5; outline-offset: 2px; }
.pop { position: absolute; z-index: 2147483646; top: 30px; left: 0; width: 340px; background: #fff; color: #0F172A; border-radius: 18px; box-shadow: 0 20px 50px -12px rgba(15,23,42,.35); padding: 16px; font-size: 15px; line-height: 1.45; }
.pop h3 { margin: 0 0 6px; font-size: 17px; } ul { padding-left: 18px; margin: 8px 0; }
.row { display: flex; gap: 8px; margin-top: 10px; } button.act { flex: 1; min-height: 42px; border-radius: 12px; border: 1px solid #E2E8F0; background: #fff; font: inherit; font-weight: 600; cursor: pointer; }
button.act.primary { background: #0F766E; color: #fff; border: 0; }
.badge { display: inline-flex; color: #fff; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 650; margin-top: 10px; }
.b-on_device { background: #0F766E; } .b-in_cloud { background: #4F46E5; } .b-rules { background: #475569; }
.vres { margin-top: 10px; border-radius: 12px; padding: 10px; background: #FFFBEB; } .v-suspicious { background: #FEF2F2; } .v-official { background: #F0FDF4; }
pre { white-space: pre-wrap; background: #EEF0FF; border-radius: 10px; padding: 8px; font-size: 12px; max-height: 140px; overflow: auto; }
a { color: #0F766E; }
`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const LABEL = { on_device: '🛡 On this device', in_cloud: '☁ Cloud · redacted', rules: '🛡 Basic protection' } as const;

export function addBadge(anchor: HTMLElement, v: { badge: string; red_flags: string[]; source: keyof typeof LABEL; link?: string; onVerify?: () => Promise<VerifyOutcome | { error: string }> }) {
  if (anchor.querySelector('askkin-badge') || anchor.nextElementSibling?.tagName === 'ASKKIN-BADGE') return;
  const host = document.createElement('askkin-badge');
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>${CSS}</style><button class="pill" aria-expanded="false" aria-haspopup="dialog">⚠ ${esc(v.badge)}</button>
    <div class="pop" role="dialog" aria-label="Why this message looks risky" hidden>
      <h3>This message looks like a scam</h3>
      <ul>${v.red_flags.slice(0, 3).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <p>Don't click links, pay, or share codes. If unsure, ask family first.</p>
      <div class="row">${v.link ? '<button class="act primary verify">Verify the link</button>' : ''}<button class="act close">Got it</button></div>
      <div class="vwrap" aria-live="polite"></div>
      <span class="badge b-${v.source}">${LABEL[v.source]}</span>
    </div>`;
  const pill = root.querySelector<HTMLButtonElement>('.pill')!, pop = root.querySelector<HTMLElement>('.pop')!;
  const toggle = (show: boolean) => { pop.hidden = !show; pill.setAttribute('aria-expanded', String(show)); };
  pill.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggle(pop.hidden); });
  root.querySelector('.close')!.addEventListener('click', (e) => { e.stopPropagation(); toggle(false); });
  root.querySelector('.verify')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const w = root.querySelector<HTMLElement>('.vwrap')!;
    w.innerHTML = '<div class="vres">Checking just this link…</div>';
    const r = await v.onVerify!();
    if ('error' in r) { w.innerHTML = '<div class="vres">Couldn\'t check right now. Don\'t open it.</div>'; return; }
    const title = { official: '✅ Official', suspicious: '⚠ Looks suspicious', unknown: '❔ Not confirmed' }[r.verdict];
    w.innerHTML = `<div class="vres v-${r.verdict}"><b>${title}:</b> ${esc(r.entity.value)}<br>${esc(r.explanation)}
      <div><span class="badge b-${r.source}">${LABEL[r.source]}</span></div>
      <details><summary>What was sent</summary>${r.sent ? `<pre>${esc(r.sent.text)}</pre>` : '<p>Nothing left this computer.</p>'}</details></div>`;
  });
  anchor.insertAdjacentElement('beforeend', host);
}
