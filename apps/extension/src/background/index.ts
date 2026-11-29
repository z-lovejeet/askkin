// Background service worker: opens the side panel, keeps the offscreen AI host alive, routes guard
// requests from content scripts, and tracks ARRIVAL CONTEXT (SPEC B7.3): did this tab come from a
// chat/email message, and is this a first visit to the domain? State lives in chrome.storage.session
// because MV3 service workers sleep.
import { arrivedFromMessage, registrableDomain } from '@askkin/shared/content';
import type { Arrival, ShieldSettings, ToBackground, ToOffscreen, OffscreenStatus } from '../lib/messages';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

const OFFSCREEN_URL = 'src/offscreen/index.html';
let creating: Promise<void> | null = null;
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: [chrome.offscreen.Reason.WORKERS, chrome.offscreen.Reason.DOM_PARSER],
    justification: 'Runs on-device AI (Gemini Nano via Firebase AI Logic) so Scam Shield works with the side panel closed.',
  }).finally(() => { creating = null; });
  await creating;
}
async function offscreen<T>(msg: ToOffscreen): Promise<T> { await ensureOffscreen(); return chrome.runtime.sendMessage(msg) as Promise<T>; }

chrome.runtime.onInstalled.addListener((d) => {
  void ensureOffscreen();
  if (d.reason === 'install') void chrome.tabs.create({ url: chrome.runtime.getURL('src/onboarding/index.html') });
});
chrome.runtime.onStartup.addListener(() => { void ensureOffscreen(); });

// ---------- arrival tracking ----------
type Session = { openers: Record<string, string>; clicks: Record<string, { from: string; at: number }> };
const session = async (): Promise<Session> => ({ openers: {}, clicks: {}, ...((await chrome.storage.session.get('arrivals'))['arrivals'] as Session | undefined) });
const saveSession = (s: Session) => chrome.storage.session.set({ arrivals: s });
const normUrl = (u: string) => { try { const x = new URL(u); return x.origin + x.pathname; } catch { return u; } };

chrome.tabs.onCreated.addListener(async (tab) => {
  if (!tab.id || !tab.openerTabId) return;
  const opener = await chrome.tabs.get(tab.openerTabId).catch(() => null);
  if (!opener?.url) return;
  const s = await session(); s.openers[String(tab.id)] = opener.url; await saveSession(s);
});

async function hashDomain(d: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`askkin:${d}`));
  return Array.from(new Uint8Array(buf).slice(0, 12)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** First visit = domain hash not yet in the local visited set (built going forward; hashed, never uploaded). */
async function firstVisit(url: string): Promise<boolean> {
  let host = ''; try { host = new URL(url).hostname; } catch { return false; }
  const h = await hashDomain(registrableDomain(host));
  const { 'askkin.visited': list = [] } = await chrome.storage.local.get('askkin.visited') as { 'askkin.visited'?: string[] };
  if (list.includes(h)) return false;
  await chrome.storage.local.set({ 'askkin.visited': [...list, h].slice(-5000) });
  return true;
}

async function arrival(tabId: number | undefined, url: string, referrer: string): Promise<Arrival> {
  const s = await session();
  const opener = tabId !== undefined ? s.openers[String(tabId)] : undefined;
  const click = s.clicks[normUrl(url)];
  const recentClick = click && Date.now() - click.at < 10 * 60_000 ? click.from : undefined;
  const source = [opener, recentClick, referrer].find((x) => x && arrivedFromMessage(x));
  return { fromMessage: Boolean(source), newDomain: await firstVisit(url), source };
}

// ---------- settings ----------
async function settings(): Promise<ShieldSettings> {
  const st = await offscreen<OffscreenStatus>({ target: 'offscreen', type: 'status' }).catch(() => null);
  const local = await chrome.storage.local.get(['askkin.trustedPhone', 'askkin.trustedName', 'askkin.shield', 'askkin.lang']);
  return {
    pause: st?.thresholds.pause ?? 70, badge: st?.thresholds.badge ?? 55, popup: st?.thresholds.popup ?? 40,
    trustedPhone: (local['askkin.trustedPhone'] as string) ?? '', trustedName: (local['askkin.trustedName'] as string) ?? 'family',
    enabled: local['askkin.shield'] !== false, lang: (local['askkin.lang'] as string) ?? 'en',
  };
}

chrome.runtime.onMessage.addListener((msg: ToBackground, sender, sendResponse) => {
  if ((msg as { target?: string })?.target === 'offscreen') return false; // meant for the AI host
  const reply = (p: Promise<unknown>) => { p.then(sendResponse, (e) => sendResponse({ error: String((e as Error)?.message ?? e) })); return true; };
  switch (msg?.type) {
    case 'ensure-offscreen': return reply(ensureOffscreen().then(() => true));
    case 'guard': { const { type: _t, ...op } = msg; return reply(offscreen({ target: 'offscreen', type: 'guard', ...op } as ToOffscreen)); }
    case 'settings': return reply(settings());
    case 'arrival': return reply(arrival(sender.tab?.id, msg.url, msg.referrer));
    case 'link-clicked': return reply((async () => {
      if (!sender.tab?.url) return false;
      const s = await session(); s.clicks[normUrl(new URL(msg.href, sender.tab.url).href)] = { from: sender.tab.url, at: Date.now() }; await saveSession(s); return true;
    })());
    case 'close-tab': return reply(sender.tab?.id ? chrome.tabs.remove(sender.tab.id).then(() => true) : Promise.resolve(false));
    case 'shield-event': return reply((async () => {
      const { 'askkin.history': list = [] } = await chrome.storage.local.get('askkin.history') as { 'askkin.history'?: unknown[] };
      list.unshift({ id: crypto.randomUUID(), at: Date.now(), kind: 'scam', title: msg.kind === 'pause' ? `Paused: ${msg.line}` : `Message flagged: ${msg.line}`, summary: msg.scenario, source: msg.source });
      await chrome.storage.local.set({ 'askkin.history': list.slice(0, 30) });
      void offscreen({ target: 'offscreen', type: 'family-alert', kind: msg.kind, scenario: msg.scenario, risk: msg.risk, line: msg.line }).catch(() => {});
      return true;
    })());
    default: return false;
  }
});
