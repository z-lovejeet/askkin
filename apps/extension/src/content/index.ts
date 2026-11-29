// Scam Shield content script (all sites). Deterministic prefilters decide WHEN to ask the on-device
// model; nothing here leaves the device except Verify's single entity (via the background → T6).
//  • Pop-up guard: takeover signals + scary text → T2 → Pause card            (SPEC B6 flow 2)
//  • Moment of action: sensitive field AND (from a message OR new domain) → T4 → Pause card (flow 3)
//  • Message radar: adapters → prefilter → T3 → badge                          (flow 4)
import {
  actionLine, messageNeedsCheck, popupScore, riskyLink, sensitiveField, shouldCheckAction, toEntity,
  type GuardVerdict, type SensitiveKind, type VerifyOutcome,
} from '@askkin/shared/content';
import { toBackground, type Arrival, type ShieldSettings } from '../lib/messages';
import { showPause } from './overlay/pause';
import { addBadge } from './overlay/badge';
import { ADAPTERS } from './adapters';

if (!(window as unknown as { __askkinGuard?: boolean }).__askkinGuard && window.top === window) {
  (window as unknown as { __askkinGuard?: boolean }).__askkinGuard = true;
  void main();
}

type Reply<T> = T | { error: string };
const ok = <T>(r: Reply<T> | undefined): r is T => !!r && !(r as { error?: string }).error;
/** Deterministic pop-up score at which the Pause card shows immediately (scary text + phone/brand, or takeover + scary). */
const POPUP_INSTANT = 60;

async function main() {
  const DEFAULTS: ShieldSettings = { pause: 70, badge: 55, popup: 40, trustedPhone: '', trustedName: 'family', enabled: true, lang: 'en' };
  const settings = await Promise.race([toBackground<ShieldSettings>({ type: 'settings' }).catch(() => DEFAULTS), new Promise<ShieldSettings>((r) => setTimeout(() => r(DEFAULTS), 400))]);
  if (!settings?.enabled) return;
  const early = new Set((document.documentElement.dataset.askkinSig ?? '').split(','));
  const signals = { fullscreen: early.has('fullscreen'), beforeUnload: early.has('beforeunload'), manyAlerts: early.has('alerts'), audioAutoplay: early.has('audio') };
  addEventListener('message', (e) => {
    if (e.source !== window || e.data?.__askkin !== 'signal') return;
    if (e.data.signal === 'fullscreen') signals.fullscreen = true;
    if (e.data.signal === 'beforeunload') signals.beforeUnload = true;
    if (e.data.signal === 'alerts') signals.manyAlerts = true;
    if (e.data.signal === 'audio') signals.audioAutoplay = true;
  });
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) { signals.fullscreen = true; void popupCheck(); } });

  const arrival = await Promise.race([toBackground<Arrival>({ type: 'arrival', url: location.href, referrer: document.referrer }).catch(() => ({ fromMessage: false, newDomain: false })), new Promise<Arrival>((r) => setTimeout(() => r({ fromMessage: false, newDomain: false }), 600))]);
  const verifyHere = (target = location.href) => toBackground<Reply<VerifyOutcome>>({ type: 'guard', op: 'verify', entity: toEntity(target) });
  const leave = () => { if (history.length > 1) history.back(); else void toBackground({ type: 'close-tab' }); };
  let paused = false;
  // T7: translate the dynamic Pause text (on device for es/de/fr/ja, cloud with redacted text for Hindi).
  const translate = async (h: { update: (x: Record<string, unknown>) => void }, line: string, flags: string[]) => {
    if (settings.lang === 'en') return;
    const r = await toBackground<Reply<{ lines: string[]; source: GuardVerdict['source'] }>>({ type: 'guard', op: 'localize', lines: [line, ...flags], lang: settings.lang }).catch(() => undefined);
    if (ok(r) && r.source !== 'rules') h.update({ line: r.lines[0], flags: r.lines.slice(1), translatedBy: r.source });
  };

  const pause = (v: { line: string; flags: string[]; source: GuardVerdict['source']; risk?: number; pending?: boolean; scenario?: string }) => {
    paused = true;
    if (!v.pending) void toBackground({ type: 'shield-event', kind: 'pause', scenario: v.scenario ?? 'other', risk: v.risk ?? 0, line: v.line, source: v.source });
    const h = showPause({ ...v, lang: settings.lang, trustedPhone: settings.trustedPhone, trustedName: settings.trustedName, onVerify: () => verifyHere(), onLeave: leave });
    if (!v.pending) void translate(h, v.line, v.flags);
    return h;
  };

  // ---------------- 1. Pop-up guard ----------------
  // Speed matters more than certainty here: with strong deterministic evidence (score ≥ 60) the Pause card
  // appears INSTANTLY, then on-device T2 confirms and adds its reasons (D22). Medium scores wait for T2.
  let popupDone = false;
  async function popupCheck() {
    if (popupDone || paused) return;
    const text = document.body?.innerText ?? '';
    const sig = { ...signals, firstSeenToday: arrival.newDomain, text };
    const { score, reasons } = popupScore(sig);
    if (score < settings!.popup) return;
    popupDone = true;
    const ask = toBackground<Reply<GuardVerdict>>({ type: 'guard', op: 'page', signals: { ...sig, text: text.slice(0, 5000) } });
    const line = 'This page is trying to scare you into calling or paying. Close it. You did nothing wrong.';
    if (score >= POPUP_INSTANT) {
      const h = pause({ line, flags: reasons, source: 'rules', risk: score, scenario: 'tech_support_popup', pending: true });
      void toBackground({ type: 'shield-event', kind: 'pause', scenario: 'tech_support_popup', risk: score, line, source: 'rules' });
      const v = await Promise.race([ask, new Promise<undefined>((r) => setTimeout(() => r(undefined), 8000))]);
      if (ok(v)) {
        if (v.risk < 40) { h.close(); paused = false; return; } // Nano is confident it's safe: get out of the way
        h.update({ flags: v.red_flags.length ? v.red_flags : reasons, source: v.source, risk: Math.max(v.risk, score), pending: false });
        void translate(h, line, v.red_flags.length ? v.red_flags : reasons);
      } else {
        h.update({ pending: false }); // keep the rules verdict; never leave her waiting
        void translate(h, line, reasons);
      }
      await h.result;
      return;
    }
    const v = await ask;
    if (ok(v) && v.risk >= settings!.pause) {
      const h = pause({ line, flags: v.red_flags, source: v.source, risk: v.risk, scenario: v.scenario });
      await h.result;
    }
  }
  void popupCheck();
  setTimeout(() => void popupCheck(), 1500);
  setTimeout(() => void popupCheck(), 4000);

  // ---------------- 2. Moment-of-action guard ----------------
  const labelFor = (el: HTMLInputElement) =>
    (el.labels?.[0]?.textContent ?? el.getAttribute('aria-label') ?? el.placeholder ?? '').replace(/\s+/g, ' ').trim();
  const kindOf = (el: HTMLInputElement): SensitiveKind | null =>
    sensitiveField({ name: el.name, id: el.id, autocomplete: el.autocomplete, placeholder: el.placeholder, label: labelFor(el), inputmode: el.inputMode, maxLength: el.maxLength > 0 ? el.maxLength : undefined });
  const scanFields = () => Array.from(document.querySelectorAll<HTMLInputElement>('input:not([type=hidden]):not([type=checkbox]):not([type=radio])'))
    .map((el) => ({ el, kind: kindOf(el) })).filter((x): x is { el: HTMLInputElement; kind: SensitiveKind } => x.kind !== null);

  let actionVerdict: Promise<Reply<GuardVerdict>> | null = null;
  let actionHandled = false;
  const startActionCheck = (kinds: SensitiveKind[], labels: string[]) => {
    actionVerdict ??= toBackground<Reply<GuardVerdict>>({
      type: 'guard', op: 'action',
      input: { kinds, labels, excerpt: (document.body?.innerText ?? '').slice(0, 4000), fromMessage: arrival.fromMessage, newDomain: arrival.newDomain, domain: location.hostname },
    });
    return actionVerdict;
  };
  // Pre-run T4 as soon as a qualifying form appears, so the verdict is usually ready by the time she focuses a field.
  const maybePrecheck = () => {
    const f = scanFields();
    if (f.length && shouldCheckAction({ sensitive: true, fromMessage: arrival.fromMessage, newDomain: arrival.newDomain })) {
      void startActionCheck([...new Set(f.map((x) => x.kind))], f.map((x) => labelFor(x.el)));
    }
  };
  maybePrecheck();
  new MutationObserver(() => { if (!actionVerdict) maybePrecheck(); }).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('focusin', async (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || actionHandled || paused) return;
    const kind = kindOf(el);
    if (!kind || !shouldCheckAction({ sensitive: true, fromMessage: arrival.fromMessage, newDomain: arrival.newDomain })) return;
    actionHandled = true;
    el.blur();
    const f = scanFields();
    const kinds = [...new Set([kind, ...f.map((x) => x.kind)])];
    const line = actionLine({ kinds, fromMessage: arrival.fromMessage, newDomain: arrival.newDomain });
    // Show the card immediately (blocking input) while Nano finishes, then fill in the verdict.
    const h = pause({ line, flags: [], source: 'on_device', pending: true });
    const v = await startActionCheck(kinds, f.map((x) => labelFor(x.el)));
    if (ok(v)) {
      if (v.risk < settings.pause) { h.close(); paused = false; el.focus(); return; } // T4 decides (SPEC B6 flow 3): low risk, let her continue
      h.update({ line: v.line, flags: v.red_flags, source: v.source, risk: v.risk, pending: false });
      void translate(h, v.line, v.red_flags);
      void toBackground({ type: 'shield-event', kind: 'pause', scenario: v.scenario, risk: v.risk, line: v.line, source: v.source });
    } else {
      h.update({ pending: false, source: 'rules', flags: ['A page you reached this way is asking for sensitive details'] });
    }
    if ((await h.result) === 'continue') { paused = false; el.focus(); }
  }, true);

  // Risky downloads / remote-access tools: stop the click, ask first.
  document.addEventListener('click', async (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a) return;
    if (ADAPTERS.some((ad) => ad.matches(location)) && a.closest('[data-kin-message], div.message-in, div.a3s')) void toBackground({ type: 'link-clicked', href: a.href });
    if (!riskyLink(a.href, a.textContent ?? '') || a.dataset.askkinAllowed) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const h = pause({ scenario: 'remote_access', line: actionLine({ kinds: ['remote_access_download'], fromMessage: arrival.fromMessage, newDomain: arrival.newDomain }), flags: ['Scammers use "support tools" to take control of your computer and bank account', 'Real companies never ask you to install software from a pop-up or message'], source: 'rules', risk: 90 });
    if ((await h.result) === 'continue') { paused = false; a.dataset.askkinAllowed = '1'; a.click(); }
  }, true);

  // ---------------- 3. Message radar ----------------
  const adapter = ADAPTERS.find((a) => a.matches(location));
  if (adapter) {
    const seen = new Set<string>();
    let queue = Promise.resolve();
    const scan = () => {
      for (const m of adapter.find(document)) {
        if (seen.has(m.id) || !m.text) continue;
        seen.add(m.id);
        if (!messageNeedsCheck(m.text, /^\+?\d[\d\s]{6,}$/.test(m.sender))) continue;
        queue = queue.then(async () => {
          const v = await toBackground<Reply<GuardVerdict & { badge: string }>>({ type: 'guard', op: 'message', text: m.text, sender: m.sender, channel: m.channel }).catch(() => undefined);
          if (!ok(v) || v.risk < settings.badge) return;
          addBadge(m.anchor, { badge: v.badge, red_flags: v.red_flags, source: v.source, link: m.link, onVerify: m.link ? () => verifyHere(m.link) : undefined });
          void toBackground({ type: 'shield-event', kind: 'badge', scenario: v.scenario, risk: v.risk, line: v.badge, source: v.source });
        });
      }
    };
    scan();
    let t: ReturnType<typeof setTimeout> | undefined;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 400); }).observe(document.body, { childList: true, subtree: true });
  }
}
