// Side panel (SPEC B5.2): home with one big Help me button → Help flow (progress, scam card or steps).
import { useEffect, useState } from 'react';
import { ArrowLeft, HandHeart, History, ShieldAlert, Trash2, Users } from 'lucide-react';
import { deviceAiStatus } from '@askkin/shared';
import { sendToOffscreen, type OffscreenStatus } from '../lib/messages';
import { Button, Card, StatusRow } from '../ui/components';
import { useHelpFlow, type Src } from './help/useHelpFlow';
import { ConsentView, ErrorView, ProgressView, ScamCard, StepsView, WhatWasSent } from './help/HelpViews';
import { warmOcr } from '../lib/ocr';
import { clearHistory, loadHistory, type HistoryItem } from '../lib/history';
import { getLang, LANGS, setLang, type Lang } from '../lib/settings';
import '../lib/kin';

/** Keep Gemini Nano loaded while the panel is open: the first call after Chrome starts can take ~20 s cold (Phase 0). */
let warmSession: unknown = null;
async function warmModel() {
  const LM = (globalThis as unknown as { LanguageModel?: { create(o: unknown): Promise<unknown> } }).LanguageModel;
  if (!LM || warmSession || (await deviceAiStatus(true)) !== 'available') return;
  warmSession = await LM.create({ expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] }).catch(() => null);
}

export function App() {
  const [status, setStatus] = useState<OffscreenStatus | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [lang, setLangState] = useState<Lang>('en');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [badge, setBadge] = useState<null | 'triage' | 'steps'>(null);
  const flow = useHelpFlow(lang);
  const st = flow.state;

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    void getLang().then(setLangState);
    void loadHistory().then(setHistory);
    void warmOcr(); void warmModel();
    (async () => {
      try {
        await chrome.runtime.sendMessage({ type: 'ensure-offscreen' });
        setStatus(await sendToOffscreen<OffscreenStatus>({ target: 'offscreen', type: 'status' }));
      } catch { setStatus(null); }
    })();
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);
  useEffect(() => { if (st.stage === 'idle' || st.stage === 'help' || st.stage === 'scam') void loadHistory().then(setHistory); }, [st.stage]);

  const deviceReady = status ? status.deviceAi === 'available' : null;
  const home = st.stage === 'idle';
  const badgeSource: Src = badge === 'steps' ? st.steps?.source ?? 'in_cloud' : st.triage?.source ?? 'on_device';
  const badgeSent = badge === 'steps' ? st.steps?.sent ?? null : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-5 pb-3 pt-5">
        {home ? (
          <div className="flex items-center gap-3">
            <img src="/icons/icon48.png" alt="" className="size-10 rounded-xl" />
            <div><h1 className="text-xl font-bold leading-tight">Kin Guard</h1><p className="text-sm text-ink-600">by AskKin</p></div>
          </div>
        ) : (
          <button onClick={flow.reset} className="-ml-2 flex items-center gap-2 rounded-xl px-2 py-2 font-semibold hover:bg-white"><ArrowLeft aria-hidden className="size-5" /> Home</button>
        )}
        <label className="flex items-center gap-2 text-sm text-ink-600">
          <span className="sr-only">Language</span>
          <select value={lang} onChange={(e) => { const l = e.target.value as Lang; setLangState(l); void setLang(l); }} className="min-h-10 rounded-xl border border-line bg-white px-2 text-base text-ink-900">
            {(Object.keys(LANGS) as Lang[]).map((l) => <option key={l} value={l}>{LANGS[l].label}</option>)}
          </select>
        </label>
      </header>

      <main className="flex-1 space-y-4 px-5 pb-6">
        {home && (
          <>
            <Card className="bg-gradient-to-b from-white to-kin-teal-50">
              <p className="text-[22px] font-semibold leading-snug">Stuck on something?</p>
              <p className="mt-1 text-ink-600">I'll look at your screen here on this computer and show you what to click.</p>
              <Button className="mt-5 w-full min-h-16 text-xl" onClick={flow.start} aria-describedby="help-note"><HandHeart aria-hidden className="size-7" /> Help me</Button>
              <p id="help-note" className="mt-3 text-center text-sm text-ink-600">Your screen never leaves this computer.</p>
            </Card>
            <Card>
              <h2 className="text-lg font-semibold">Scam Shield</h2>
              <ul aria-live="polite" className="mt-1 divide-y divide-line">
                <StatusRow ok={true} label="Watching for scams" detail="On" />
                <StatusRow ok={deviceReady} label="Helper on this computer" detail={status ? (deviceReady ? 'Ready' : status.deviceAi === 'no_api' ? 'Basic protection' : 'Getting ready') : 'Checking'} />
                <StatusRow ok={true} label={online ? 'Online' : 'Offline: Scam Shield still on'} detail={online ? undefined : 'OK'} />
                <StatusRow ok={false} label="Family" detail="Not connected yet" />
              </ul>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-semibold"><History aria-hidden className="size-5 text-ink-600" /> Recent</h2>
                {history.length > 0 && <button onClick={() => void clearHistory().then(() => setHistory([]))} className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-ink-600 hover:bg-mist"><Trash2 aria-hidden className="size-4" /> Delete all</button>}
              </div>
              {history.length === 0 ? <p className="mt-2 text-ink-600">Nothing yet. When something looks wrong, I'll tell you here, calmly.</p> : (
                <ul className="mt-2 divide-y divide-line">
                  {history.slice(0, 5).map((h) => (
                    <li key={h.id} className="flex gap-3 py-2.5">
                      {h.kind === 'scam' ? <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger-red-700" /> : <HandHeart aria-hidden className="mt-0.5 size-5 shrink-0 text-kin-teal-700" />}
                      <div className="min-w-0"><p className="truncate font-medium">{h.title}</p><p className="text-sm text-ink-600">{new Date(h.at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</p></div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}
        {['capture', 'ocr', 'triage', 'steps'].includes(st.stage) && <ProgressView stage={st.stage} />}
        {st.stage === 'scam' && <ScamCard state={st} onDone={flow.reset} onBadge={() => setBadge('triage')} />}
        {st.stage === 'help' && <StepsView state={st} lang={lang} onBadge={setBadge} onDone={flow.reset} onStuck={() => alert('Family connection arrives in the next build.')} onAsk={flow.askAgain} />}
        {st.stage === 'consent' && <ConsentView onYes={flow.consentAndAsk} onNo={flow.reset} />}
        {st.stage === 'error' && <ErrorView message={st.error ?? 'Something went wrong.'} onRetry={flow.start} onHome={flow.reset} />}
      </main>

      {home && (
        <footer className="sticky bottom-0 border-t border-line bg-white/90 px-5 py-3 backdrop-blur">
          <Button variant="secondary" className="w-full"><Users aria-hidden className="size-5" /> Connect with family</Button>
        </footer>
      )}
      <WhatWasSent open={badge !== null} onClose={() => setBadge(null)} source={badgeSource} sent={badgeSent} />
    </div>
  );
}
